=== DASHBOARD FRONTEND LOGIC SKELETON ===


==================================================
🎨 FRONTEND DESIGN & UI MANIFESTO
==================================================
> **Note to AI:** This project is a frontend-only portal. 
> Heavy JSX/UI code has been truncated from the files below to save context space.
> When generating new components, match the existing design language.
==================================================


--------------------------------------------------
🖥️ FILE: /app/dashboard/admit-cards/admitpage - Copy (2).jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function AdmitCardGenerator() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  
  // Filter States
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  // Dynamically includes NEXT year down to 4 years ago
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  // ------------------------------------------
  
  // Data States
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // UI & Print States
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);

  // Print Configuration States
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A PAN-INDIA REGISTERED NATIONAL LEVEL SOCIETY), REGISTERED UNDER THE\nSOCIETIES REGISTRATION ACT XXI OF 1860 (GOVT. OF INDIA). REGISTRATION NO-S/RS/DW(SW)/1618/2019.\nREG.OFFICE-RZI-9/211, WEST SAGARPUR, NEW DELHI-110046.\n\"SYLLABUS FOR CHILD ART & CRAFT\"- RECOGNIZED BY THE GLOBAL OPEN UNIVERSITY.\nREGISTERED UNDER THE GOVT. OF INDIA. WEBSITE-WWW.CFAC.IN",
      courseStage: "", 
      examCenter: "" 
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => {
      setHasLoaded(false);
  }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true);
      setHasLoaded(false); 
      try {
          // Fetch Students
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === selectedSchool && 
                  s.stream === selectedStream && 
                  s.class_grade === selectedCourse
              );
              setStudents(filtered);
          }

          // Fetch Subjects (No marks needed for admit cards!)
          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

      } catch (err) { console.error("Failed to load roster", err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped to this course yet!");
      setPrintTarget(studentList);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      setStudentsToPrint(printTarget);
      
      setTimeout(() => {
          window.print();
          setTimeout(() => setStudentsToPrint([]), 500); 
      }, 1500); 
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // =========================================================================
  // THE ADMIT CARD TEMPLATE (A4 PORTRAIT - 2 A5 ADMIT CARDS PER PAGE)
  // =========================================================================
  const pdfAdmitCards = (() => {
      // 1. Group students into pairs so 2 A5 cards fit on exactly 1 A4 page.
      const chunkedStudents = [];
      for (let i = 0; i < studentsToPrint.length; i += 2) {
          chunkedStudents.push(studentsToPrint.slice(i, i + 2));
      }

      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/admit-cards/admitpage - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function AdmitCardGenerator() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  
  // Filter States
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  // Dynamically includes NEXT year down to 4 years ago
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  // ------------------------------------------
  
  // Data States
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // UI & Print States
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);

  // Print Configuration States
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A PAN-INDIA REGISTERED NATIONAL LEVEL SOCIETY), REGISTERED UNDER THE\nSOCIETIES REGISTRATION ACT XXI OF 1860 (GOVT. OF INDIA). REGISTRATION NO-S/RS/DW(SW)/1618/2019.\nREG.OFFICE-RZI-9/211, WEST SAGARPUR, NEW DELHI-110046.\n\"SYLLABUS FOR CHILD ART & CRAFT\"- RECOGNIZED BY THE GLOBAL OPEN UNIVERSITY.\nREGISTERED UNDER THE GOVT. OF INDIA. WEBSITE-WWW.CFAC.IN",
      courseStage: "", 
      examCenter: "" 
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => {
      setHasLoaded(false);
  }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true);
      setHasLoaded(false); 
      try {
          // Fetch Students
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === selectedSchool && 
                  s.stream === selectedStream && 
                  s.class_grade === selectedCourse
              );
              setStudents(filtered);
          }

          // Fetch Subjects (No marks needed for admit cards!)
          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

      } catch (err) { console.error("Failed to load roster", err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped to this course yet!");
      setPrintTarget(studentList);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      setStudentsToPrint(printTarget);
      
      setTimeout(() => {
          window.print();
          setTimeout(() => setStudentsToPrint([]), 500); 
      }, 1500); 
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // =========================================================================
  // THE ADMIT CARD TEMPLATE (A4 PORTRAIT - 2 A5 ADMIT CARDS PER PAGE)
  // =========================================================================
  const pdfAdmitCards = (() => {
      // 1. Group students into pairs so 2 A5 cards fit on exactly 1 A4 page.
      const chunkedStudents = [];
      for (let i = 0; i < studentsToPrint.length; i += 2) {
          chunkedStudents.push(studentsToPrint.slice(i, i + 2));
      }

      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/admit-cards/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function AdmitCardGenerator() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  
  // Filter States
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  // Dynamically includes NEXT year down to 4 years ago
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  // ------------------------------------------
  
  // Data States
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // UI & Print States
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);

  // Print Configuration States
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printProgress, setPrintProgress] = useState(0);
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A pan-India registered National level society), Registered under the Societies Registration Act XXI of 1860 (Govt. of India). Registration No-S/RS/DW(SW)/1618/2019.\nReg. Office-RZI-9/211, West Sagarpur, New Delhi-110046. Registered Under E-Anudaan (Ministry of Social Justice & Empowerment), CSR (Ministry of Corporate Affairs), Niti Aayog (Govt. of India).\n\"Syllabus for child art & craft\" - Recognized by The Global Open University & Approved by the academic team of SOAD, K.R Mangalam University. Registered under the Copyright Act (Govt. of India). www.cfac.in",
      courseStage: "", 
      examCenter: "" 
  });
  
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => {
      setHasLoaded(false);
  }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true);
      setHasLoaded(false); 
	  setSelectedStudentIds([]); // Clear selection when fetching a new roster
      try {
          // FAST FETCH: Asks the DB for the exact examinees needed, skipping the frontend filter entirely
          const stuRes = await fetch(`https://cfac.in/api/students/roster?school_code=${encodeURIComponent(selectedSchool)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}`);
          
          if (stuRes.ok) {
              setStudents(await stuRes.json());
          }

          // Fetch Subjects (No marks needed for admit cards!)
          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

      } catch (err) { 
          console.error("Failed to load roster", err); 
      } finally { 
          setLoading(false); 
          setHasLoaded(true); 
      }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped to this course yet!");
      setPrintTarget(studentList);
      setShowPrintModal(true); 
  };

  const executePrint = async () => {
      setShowPrintModal(false);
      setIsPreparingPrint(true);
      setPrintProgress(0);

      const total = printTarget.length;
      // Chunk size 12 means 6 A4 pages per tick. Keeps UI perfectly smooth.
      const chunkSize = 12; 
      let renderedSoFar = [];

      // Progressive Rendering Loop
      for (let i = 0; i < total; i += chunkSize) {
          const chunk = printTarget.slice(i, i + chunkSize);
          renderedSoFar = [...renderedSoFar, ...chunk];
          setStudentsToPrint(renderedSoFar);
          
          setPrintProgress(Math.min(100, Math.round((renderedSoFar.length / total) * 100)));
          
          // Yield thread: Lets browser paint the DOM and fetch images without freezing!
          await new Promise(resolve => setTimeout(resolve, 80)); 
      }

      // Wait slightly longer for the very last batch of photos to download
      setTimeout(() => {
          window.print();
          setTimeout(() => {
              setStudentsToPrint([]);
              setIsPreparingPrint(false);
              setPrintProgress(0);
          }, 1000); 
      }, 2000); 
  };
  
  const handleSelectAll = (e) => {
      if (e.target.checked) {
          setSelectedStudentIds(students.map(s => s.id));
      } else {
          setSelectedStudentIds([]);
      }
  };

  const handleSelectStudent = (id) => {
      if (selectedStudentIds.includes(id)) {
          setSelectedStudentIds(selectedStudentIds.filter(sId => sId !== id));
      } else {
          setSelectedStudentIds([...selectedStudentIds, id]);
      }
  };

 const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // Extract only the streams assigned to the selected school
  let uniqueStreams = [];
  if (activeSchoolData && activeSchoolData.streams_offered) {
      try {
          uniqueStreams = typeof activeSchoolData.streams_offered === 'string' 
              ? JSON.parse(activeSchoolData.streams_offered) 
              : activeSchoolData.streams_offered;
      } catch(e) {}
  } 
  
  // Fallback to all streams ONLY if no school is selected yet
  if (uniqueStreams.length === 0) {
      uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  }

  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  // =========================================================================
  // THE ADMIT CARD TEMPLATE (A4 PORTRAIT - HIGH SPEED PRINT PREVIEW OPTIMIZED)
  // =========================================================================
  const pdfAdmitCards = (() => {
      const chunkedStudents = [];
      for (let i = 0; i < studentsToPrint.length; i += 2) {
          chunkedStudents.push(studentsToPrint.slice(i, i + 2));
      }

      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/compile_code.js
--------------------------------------------------

const fs = require('fs');
const path = require('path');

// The directory where this script is located
const targetDirectory = __dirname;
// The output file that will be generated
const outputFile = path.join(targetDirectory, 'CFAC_Exam_System_Compiled.txt');

// Function to recursively get all files in a directory
const getAllFiles = (dirPath, arrayOfFiles) => {
    const files = fs.readdirSync(dirPath);
    arrayOfFiles = arrayOfFiles || [];

    files.forEach((file) => {
        const fullPath = path.join(dirPath, file);
        if (fs.statSync(fullPath).isDirectory()) {
            arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
        } else {
            // Only grab React files (.jsx, .js) and ignore the script itself
            if ((file.endsWith('.jsx') || file.endsWith('.js')) && file !== 'compile_code.js') {
                arrayOfFiles.push(fullPath);
            }
        }
    });

    return arrayOfFiles;
};

// Main execution block
try {
    console.log('🔍 Scanning directory for exam system files...');
    const allFiles = getAllFiles(targetDirectory);
    
    if (allFiles.length === 0) {
        console.log('⚠️ No .jsx or .js files found to compile.');
        process.exit();
    }

    // Initialize the output file with a header
    let compiledContent = `=========================================================================\n`;
    compiledContent += `CFAC ANNUAL EXAM MANAGEMENT SYSTEM - SOURCE CODE COMPILATION\n`;
    compiledContent += `Generated on: ${new Date().toLocaleString('en-IN')}\n`;
    compiledContent += `=========================================================================\n\n`;

    // Loop through each file, read its contents, and append it
    allFiles.forEach((filePath) => {
        const relativePath = path.relative(targetDirectory, filePath);
        const fileContent = fs.readFileSync(filePath, 'utf8');
        
        compiledContent += `\n\n/************************************************************************\n`;
        compiledContent += ` * FILE: /app/dashboard/annual-exams/${relativePath.replace(/\\/g, '/')}\n`;
        compiledContent += ` ************************************************************************/\n\n`;
        compiledContent += fileContent;
    });

    // Write everything to the final text file
    fs.writeFileSync(outputFile, compiledContent, 'utf8');
    
    console.log(`✅ Success! Compiled ${allFiles.length} files into -> CFAC_Exam_System_Compiled.txt`);
    
} catch (error) {
    console.error('❌ An error occurred while compiling:', error);
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/documents/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdClose,
  MdDeleteOutline,
  MdFolderZip,
  MdUploadFile,
  MdFileDownload,
  MdInsertDriveFile,
  MdSecurity,
  MdPublic,
  MdCheckCircleOutline // <-- YOU MUST ADD THIS
} from 'react-icons/md';

export default function DocumentVault() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('External'); // 'External' or 'Internal'
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
      title: '',
      description: '',
      category: 'External' // Default to sharing with schools
  });
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/documents`);
      if (res.ok) setDocuments(await res.json());
    } catch (err) {
      console.error("Failed to load documents", err);
    } finally {
      setLoading(false);
    }
  };

  const openUploadModal = () => {
      setFormData({
          title: '',
          description: '',
          category: activeTab
      });
      setSelectedFile(null);
      setIsModalOpen(true);
  };

  const handleFileUpload = async (e) => {
      e.preventDefault();
      if (!selectedFile) return alert("Please select a file to upload.");
      
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      const payload = new FormData();
      payload.append('title', formData.title);
      payload.append('description', formData.description);
      payload.append('category', formData.category);
      payload.append('admin_name', currentUser.name || currentUser.full_name || 'Admin');
      payload.append('vault_file', selectedFile);

      try {
          const res = await fetch('https://cfac.in/api/exam-ops/documents', {
              method: 'POST',
              body: payload
          });

          if (res.ok) {
              fetchDocuments();
              setIsModalOpen(false);
              setActiveTab(formData.category); // Switch to the tab where the file was just uploaded
          } else {
              alert("Failed to upload document.");
          }
      } catch (err) {
          alert("Network error during upload.");
      } finally {
          setSaving(false);
      }
  };

  const handleDelete = async (id) => {
      if (!confirm("Are you sure you want to permanently delete this document?")) return;
      try {
          const res = await fetch(`https://cfac.in/api/exam-ops/documents/${id}`, { method: 'DELETE' });
          if (res.ok) fetchDocuments();
      } catch (err) {
          alert("Network error.");
      }
  };

  // Filter Logic: Tab -> Search Query
  const displayedDocs = documents.filter(d => {
      if (d.category !== activeTab) return false;
      const matchesSearch = d.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            d.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
  });

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/examiners/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdSearch, 
  MdAddBox, 
  MdClose,
  MdEdit,
  MdOutlineSupervisorAccount,
  MdPhone,
  MdEmail,
  MdWorkspacePremium,
  MdUploadFile,
  MdOutlineBadge,
  MdDeleteOutline,
  MdOutlineAccessTime
} from 'react-icons/md';

// Helper to reliably get local datetime string for input
const getLocalISOString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
};

export default function ExaminerRoster() {
  const router = useRouter();
  const [examiners, setExaminers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals & States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adminName, setAdminName] = useState("Admin");
  
  // Timeline State
  const [examinerTimelineModal, setExaminerTimelineModal] = useState(null);
  const [newNote, setNewNote] = useState({ text: '', date: '' });

  // Form State
  const [formData, setFormData] = useState({
      id: null, full_name: '', father_name: '', phone: '', whatsapp: '', email: '', 
      address: '', other_details: '', remarks: '',
      photo_url: '', id_document_url: ''
  });

  // Dynamic Qualifications State
  const [qualifications, setQualifications] = useState([
      { id: Date.now(), type: 'Education', detail: '' }
  ]);

  const [files, setFiles] = useState({ photo: null, id_doc: null });

  useEffect(() => {
    // Catch real admin name securely on load
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    setAdminName(currentUser.name || currentUser.full_name || 'Admin');
    
    fetchExaminers();
  }, []);

  const fetchExaminers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/examiners`);
      if (res.ok) setExaminers(await res.json());
      else throw new Error("API not ready");
    } catch (err) {
      console.error("Failed to load examiners", err);
      // Dummy data for UI demonstration
      setExaminers([
          { 
              id: 1, full_name: 'Rajesh Sharma', phone: '9876543210', email: 'rajesh@example.com', 
              qualifications: '[{"type":"Education","detail":"M.F.A in Fine Arts"}, {"type":"Experience","detail":"5 Years as Lead Art Teacher"}]', 
              pending_dues: 2500, duty_count: 3, status: 'Active', operations_data: { conversations: [] }
          },
          { 
              id: 2, full_name: 'Anita Desai', phone: '9123456780', email: 'anita.d@example.com', 
              qualifications: '[{"type":"Education","detail":"B.F.A"}]', 
              pending_dues: 0, duty_count: 1, status: 'Active', operations_data: { conversations: [] } 
          },
          { 
              id: 3, full_name: 'Vikram Singh', phone: '9988776655', email: 'vikram@example.com', 
              qualifications: '[{"type":"Certification","detail":"Diploma in Craft"}]', 
              pending_dues: 0, duty_count: 0, status: 'Active', operations_data: { conversations: [] } 
          }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // --- PERFECTED EDIT LOGIC ---
  const openForm = (examiner = null) => {
      if (examiner) {
          setFormData({ ...examiner });
          try {
              const parsed = JSON.parse(examiner.qualifications);
              if (Array.isArray(parsed) && parsed.length > 0) {
                  setQualifications(parsed);
              } else {
                  setQualifications([{ id: Date.now(), type: 'Education', detail: examiner.qualifications || '' }]);
              }
          } catch (e) {
              setQualifications([{ id: Date.now(), type: 'Education', detail: examiner.qualifications || '' }]);
          }
      } else {
          setFormData({
              id: null, full_name: '', father_name: '', phone: '', whatsapp: '', email: '', 
              address: '', other_details: '', remarks: '',
              photo_url: '', id_document_url: ''
          });
          setQualifications([{ id: Date.now(), type: 'Education', detail: '' }]);
      }
      setFiles({ photo: null, id_doc: null });
      setIsFormOpen(true);
  };

  const addQualification = () => setQualifications([...qualifications, { id: Date.now(), type: 'Education', detail: '' }]);
  const updateQualification = (id, field, value) => setQualifications(qualifications.map(q => q.id === id ? { ...q, [field]: value } : q));
  const removeQualification = (id) => setQualifications(qualifications.filter(q => q.id !== id));

  const handleSaveExaminer = async (e) => {
      e.preventDefault();
      setSaving(true);
      
      try {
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

          if (files.photo) formDataToSend.append('photo', files.photo);
          if (files.id_doc) formDataToSend.append('id_doc', files.id_doc);

          const res = await fetch(`https://cfac.in/api/exam-ops/examiners`, {
              method: 'POST',
              body: formDataToSend
          });

          if (!res.ok) {
              const errorData = await res.json();
              throw new Error(errorData.error || 'Failed to save examiner profile.');
          }

          alert(`Examiner ${formData.id ? 'Updated' : 'Registered'} Successfully!`);
          setIsFormOpen(false); 
          fetchExaminers();     
          
      } catch (err) {
          console.error("Save Error:", err);
          alert(`Error: ${err.message}`);
      } finally {
          setSaving(false);
      }
  };

  // --- ADD EXAMINER TIMELINE NOTE ---
  const addExaminerNote = async () => {
    if (!newNote.text.trim()) return;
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
            setExaminers(prev => prev.map(ex => {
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
            }));
            setNewNote({ text: '', date: getLocalISOString() });
        } else {
             alert("Failed to save note to server.");
        }
    } catch (error) {
        alert("Network error saving note.");
    }
  };

  const handleGenerateCertificate = (examiner) => {
      alert(`Generating Official Certificate of Honour for ${examiner.full_name}...`);
  };

  const displayQualificationsFlat = (qualString) => {
      try {
          const parsed = JSON.parse(qualString);
          if (Array.isArray(parsed)) {
              return parsed.map(q => q.detail).join(', ');
          }
      } catch(e) {}
      return qualString || 'N/A';
  };

  const filteredExaminers = examiners.filter(e => 
      e.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      e.phone?.includes(searchQuery)
  );

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/examiners/[id]/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  MdArrowBack, MdOutlineBadge, MdPayment, MdWorkspacePremium, 
  MdSchool, MdEventNote, MdCheckCircle, MdOutlineSupervisorAccount, 
  MdPhone, MdEmail, MdLocationOn, MdWorkOutline, MdMoreVert, MdDescription,
  MdAttachMoney, MdSave, MdHistory, MdSend
} from 'react-icons/md';

const API_BASE_URL = 'https://cfac.in'; 

export default function ExaminerProfile() {
  const params = useParams();
  const router = useRouter();
  
  const [examiner, setExaminer] = useState(null);
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); 
  const [toast, setToast] = useState(null);
  
  const [adminName, setAdminName] = useState("Admin");
  const [honorariumInputs, setHonorariumInputs] = useState({});
  const [updatingDuty, setUpdatingDuty] = useState(null);
  const [newNote, setNewNote] = useState('');

  // Helper for UI Feedback
  const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  const fetchProfileData = async () => {
      setLoading(true);
      try {
          const res = await fetch(`${API_BASE_URL}/api/exam-ops/examiners/${params.id}`);
          if (!res.ok) throw new Error("Profile not found");
          
          const data = await res.json();
          setExaminer(data.examiner);
          setDuties(data.duties);
          
          // Seed the inputs with existing database amounts
          const initialInputs = {};
          data.duties.forEach(duty => {
              initialInputs[duty.id] = duty.honorarium_amount || '';
          });
          setHonorariumInputs(initialInputs);
          
      } catch (err) {
          console.error("Failed to fetch examiner:", err);
          setExaminer(null);
      } finally {
          setLoading(false);
      }
  };

  useEffect(() => {
    // Catch real admin name securely on load
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    setAdminName(currentUser.name || currentUser.full_name || 'Admin');

    if (params.id) fetchProfileData();
  }, [params.id]);

  const handleHonorariumChange = (dutyId, value) => {
      setHonorariumInputs(prev => ({ ...prev, [dutyId]: value }));
  };

  // --- THE FIX: SPLIT SAVE VS. PAY LOGIC ---
  const handleUpdateLedger = async (dutyId, actionType) => {
      setUpdatingDuty(dutyId);
      const amount = parseFloat(honorariumInputs[dutyId]) || 0;
      
      // 'Save' keeps it Pending, 'Pay' finalizes it
      const targetStatus = actionType === 'Pay' ? 'Paid' : 'Pending';
      
      try {
          const res = await fetch(`${API_BASE_URL}/api/exam-ops/duties/${dutyId}/honorarium`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  honorarium_amount: amount, 
                  honorarium_status: targetStatus 
              })
          });
          
          if (!res.ok) throw new Error("Failed to update ledger");
          
          fetchProfileData(); 
          showToast(actionType === 'Pay' ? "Payment finalized successfully!" : "Amount saved to pending ledger.");
          
      } catch (err) {
          showToast(`Error: ${err.message}`, "error");
      } finally {
          setUpdatingDuty(null);
      }
  };

  // --- ADD TIMELINE NOTE ---
  const handleAddNote = async () => {
      if (!newNote.trim()) return;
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
          fetchProfileData();
          showToast("Conversation note added.");
      } catch (err) {
          showToast("Failed to save conversation.", "error");
      }
  };

  if (loading) {
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/layout.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Montserrat } from 'next/font/google';
import { 
  MdSpaceDashboard, 
  MdOutlineTimeline, // <-- NEW ICON IMPORTED
  MdEventNote, 
  MdChecklistRtl, 
  MdOutlineSupervisorAccount, 
  MdFolderZip, 
  MdArrowBack
} from 'react-icons/md';

// 1. Initialize Montserrat
const montserrat = Montserrat({ 
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export default function AnnualExamsLayout({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('cfac_user');
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); } catch (e) {}
    }
  }, []);

  // --- UPDATED NAVIGATION ARRAY ---
  const navItems = [
    { name: 'Command Center', path: '/dashboard/annual-exams', icon: <MdSpaceDashboard /> },
    { name: 'Operations Tracker', path: '/dashboard/annual-exams/tracker', icon: <MdOutlineTimeline /> }, // <-- ADDED HERE
    { name: 'Center Schedules', path: '/dashboard/annual-exams/schedule', icon: <MdEventNote /> },
    { name: 'Workflow Tasks', path: '/dashboard/annual-exams/tasks', icon: <MdChecklistRtl /> },
    { name: 'Examiner Roster', path: '/dashboard/annual-exams/examiners', icon: <MdOutlineSupervisorAccount /> },
    { name: 'Document Vault', path: '/dashboard/annual-exams/documents', icon: <MdFolderZip /> },
  ];

  if (!mounted) return null;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdOutlineDomain, 
  MdOutlineAssignmentLate, 
  MdOutlineBadge, 
  MdOutlineFactCheck,
  MdAddBox,
  MdPersonAddAlt1,
  MdArrowForwardIos,
  MdFolderZip
} from 'react-icons/md';

export default function AnnualExamsDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState('2026'); 
  
  const [stats, setStats] = useState({
    upcomingExams: 0,
    completedCenters: 0,
    totalExaminers: 0,
    activeTasks: 0
  });

  useEffect(() => {
    fetchDashboardStats();
  }, [session]);

  const fetchDashboardStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/stats?session=${session}`);
      if (res.ok) {
          const data = await res.json();
          setStats(data);
      } else {
          setStats({ upcomingExams: 12, completedCenters: 4, totalExaminers: 45, activeTasks: 8 });
      }
    } catch (err) {
      console.error("Failed to load dashboard stats", err);
      setStats({ upcomingExams: 12, completedCenters: 4, totalExaminers: 45, activeTasks: 8 });
    } finally {
      setLoading(false);
    }
  };

  // Redesigned Metric Card for an Enterprise Software Look
  const MetricCard = ({ title, value, subtitle, icon, iconColor, bgSoft }) => (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col group cursor-default">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl ${bgSoft} ${iconColor} border border-white/50 shadow-sm group-hover:scale-105 transition-transform duration-300`}>
          {icon}
        </div>
      </div>
      <div>
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">{title}</h3>
        <p className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1.5">
            {loading ? <span className="animate-pulse text-slate-300">...</span> : value}
        </p>
        <p className="text-xs font-semibold text-slate-500">{subtitle}</p>
      </div>
    </div>
  );

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/schedule/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdEditCalendar, 
  MdOutlineAccessTime, 
  MdCheckCircle,
  MdClose,
  MdOutlineDomain,
  MdEventNote,
  MdDeleteOutline,
  MdHistory
} from 'react-icons/md';

export default function CenterSchedules() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [session, setSession] = useState('2026'); 
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeSchool, setActiveSchool] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
      exam_date: '',
      start_time: '10:00',
      end_time: '13:00',
      reschedule_reason: '' 
  });

  useEffect(() => {
    fetchSchedules();
  }, [session]);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/schedules?session=${session}`);
      if (res.ok) setSchedules(await res.json());
    } catch (err) {
      console.error("Failed to load schedules", err);
    } finally {
      setLoading(false);
    }
  };

  const openScheduleModal = (school) => {
      setActiveSchool(school);
      setFormData({
          exam_date: school.exam_date ? school.exam_date.split('T')[0] : '',
          start_time: school.start_time || '10:00',
          end_time: school.end_time || '13:00',
          reschedule_reason: ''
      });
      setIsModalOpen(true);
  };

  const handleSaveSchedule = async (e) => {
      e.preventDefault();
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      try {
          const res = await fetch('https://cfac.in/api/exam-ops/schedules', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  school_code: activeSchool.code,
                  exam_session: session,
                  exam_date: formData.exam_date,
                  start_time: formData.start_time,
                  end_time: formData.end_time,
                  reschedule_reason: formData.reschedule_reason,
                  previous_date: activeSchool.exam_date ? activeSchool.exam_date.split('T')[0] : null,
                  admin_name: currentUser.name || currentUser.full_name || 'Admin'
              })
          });

          if (res.ok) {
              fetchSchedules();
              setIsModalOpen(false);
          } else {
              alert("Failed to save schedule.");
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setSaving(false);
      }
  };

  const handleRemoveSchedule = async () => {
      if (!confirm("Are you sure you want to completely remove this exam schedule? This will clear the date and time.")) return;
      
      setSaving(true);
      try {
          const res = await fetch(`https://cfac.in/api/exam-ops/schedules/${activeSchool.schedule_id}`, {
              method: 'DELETE'
          });
          if (res.ok) {
              fetchSchedules();
              setIsModalOpen(false);
          } else {
              alert("Failed to remove schedule.");
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setSaving(false);
      }
  };

  const filteredSchedules = schedules.filter(s => 
      s.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalScheduled = schedules.filter(s => s.schedule_id).length;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/tasks/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdAddBox, 
  MdClose,
  MdPublic,
  MdOutlineDomain,
  MdEdit,
  MdDeleteOutline,
  MdCheckCircleOutline,
  MdFilterList
} from 'react-icons/md';

export default function WorkflowTasks() {
  const [tasks, setTasks] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search, Tab, and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('global'); // 'global' or 'specific'
  const [schoolFilter, setSchoolFilter] = useState(''); // Empty string means 'All Schools'
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
      task_name: '',
      description: '',
      is_global: true,
      target_school_code: 'ALL'
  });

  useEffect(() => {
    fetchTasks();
    fetchSchools();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/tasks`);
      if (res.ok) setTasks(await res.json());
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSchools = async () => {
      try {
          const res = await fetch('https://cfac.in/api/schools');
          if (res.ok) setSchools(await res.json());
      } catch (err) { console.error(err); }
  };

  const openTaskModal = (task = null) => {
      setActiveTask(task);
      if (task) {
          setFormData({
              task_name: task.task_name,
              description: task.description || '',
              is_global: task.is_global === 1,
              target_school_code: task.target_school_code || 'ALL'
          });
      } else {
          setFormData({
              task_name: '',
              description: '',
              is_global: activeTab === 'global', // Default to current tab
              target_school_code: 'ALL'
          });
      }
      setIsModalOpen(true);
  };

  const handleSaveTask = async (e) => {
      e.preventDefault();
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      const url = activeTask ? `https://cfac.in/api/exam-ops/tasks/${activeTask.id}` : 'https://cfac.in/api/exam-ops/tasks';
      const method = activeTask ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, {
              method: method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  task_name: formData.task_name,
                  description: formData.description,
                  is_global: formData.is_global,
                  target_school_code: formData.is_global ? 'ALL' : formData.target_school_code,
                  admin_name: currentUser.name || currentUser.full_name || 'Admin'
              })
          });

          if (res.ok) {
              fetchTasks();
              setIsModalOpen(false);
              // Switch tab automatically if they created a task for the other tab
              setActiveTab(formData.is_global ? 'global' : 'specific');
          } else {
              alert("Failed to save task.");
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setSaving(false);
      }
  };

  const handleDeleteTask = async (id) => {
      if (!confirm("Are you sure you want to permanently delete this task requirement?")) return;
      try {
          const res = await fetch(`https://cfac.in/api/exam-ops/tasks/${id}`, { method: 'DELETE' });
          if (res.ok) fetchTasks();
      } catch (err) {
          alert("Network error.");
      }
  };

  // Complex Filter Logic: Tab -> School Dropdown -> Search Query
  const displayedTasks = tasks.filter(t => {
      // 1. Text Search Filter
      const matchesSearch = t.task_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            t.target_school_code.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      // 2. Tab Filter
      if (activeTab === 'global') {
          return t.is_global === 1;
      } else {
          // 'specific' tab
          if (t.is_global === 1) return false;
          
          // 3. School Dropdown Filter (only applies if on 'specific' tab)
          if (schoolFilter && schoolFilter !== '') {
              return t.target_school_code === schoolFilter;
          }
          return true; // If no specific school is selected, show all specific tasks
      }
  });

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/annual-exams/tracker/page.tsx
--------------------------------------------------

"use client";
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  MdSearch, MdCalendarToday, MdOutlineAssignment, MdWarningAmber, 
  MdCheckCircle, MdFilterList, MdOutlineAccessTime,
  MdKeyboardArrowDown, MdClose, MdRefresh
} from 'react-icons/md';

// Helper to reliably get local datetime string for input
const getLocalISOString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
};

const getPhotoUrl = (url) => {
    if (!url) return 'https://via.placeholder.com/150';
    if (url.startsWith('http')) return url;
    return `https://cfac.in/api/${url.replace(/^\/+/, '')}`;
};

export default function OperationsTracker() {
  // State for fetched data
  const [schedules, setSchedules] = useState([]);
  const [examiners, setExaminers] = useState([]);
  const [globalTasks, setGlobalTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState(null);

  // Authentication Mock (Replace with your actual auth context/state later)
  const [adminName, setAdminName] = useState("Admin");
  
  // View & UI States
  const [activeView, setActiveView] = useState('radar'); 
  const [searchInput, setSearchInput] = useState(''); 
  const [searchQuery, setSearchQuery] = useState(''); 
  const [selectedTaskFilter, setSelectedTaskFilter] = useState('');
  
  // Accordion & Dropdown States
  const [expandedTasks, setExpandedTasks] = useState({});
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // Modal States
  const [taskModal, setTaskModal] = useState(null);
  const [taskDetailsModal, setTaskDetailsModal] = useState(null);
  const [schoolTimelineModal, setSchoolTimelineModal] = useState(null);
  const [newNote, setNewNote] = useState({ text: '', date: '' });

  // Infinite Scroll State
  const [visibleLimit, setVisibleLimit] = useState(15);
  const scrollContainerRef = useRef(null);

  // Helper for UI Feedback
  const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  // 1. Data Fetch Logic (Extracted for reusability)
  const fetchMasterData = async (isBackgroundSync = false) => {
      if (!isBackgroundSync) setIsLoading(true);
      else setIsSyncing(true);

      try {
          const [tasksRes, examinersRes, schedulesRes] = await Promise.all([
              fetch('https://cfac.in/api/exam-ops/tracker/tasks'),
              fetch('https://cfac.in/api/exam-ops/tracker/examiners'),
              fetch('https://cfac.in/api/exam-ops/tracker/schedules?session=2026')
          ]);
          
          if (tasksRes.ok) {
              const tasks = await tasksRes.json();
              setGlobalTasks(tasks);
              // Only set default filter if it hasn't been set yet
              if (tasks.length > 0 && !selectedTaskFilter) setSelectedTaskFilter(tasks[0].task_name);
          }
          if (examinersRes.ok) setExaminers(await examinersRes.json());
          if (schedulesRes.ok) setSchedules(await schedulesRes.json());

          if (isBackgroundSync) showToast("Data synced successfully.");
      } catch (error) {
          console.error("Failed to fetch tracking data:", error);
          showToast("Connection error. Could not sync data.", "error");
      } finally {
          setIsLoading(false);
          setIsSyncing(false);
      }
  };

  useEffect(() => {
      // 1. Safely grab the logged-in user's data from browser storage
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      
      // 2. Extract their name, fallback to 'Admin' just in case
      const realName = currentUser.name || currentUser.full_name || 'Admin';
      setAdminName(realName);

      // 3. Fetch the data as usual
      fetchMasterData();
  }, []);

  // Search Debounce Effect
  useEffect(() => {
      const handler = setTimeout(() => {
          setSearchQuery(searchInput);
      }, 300);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/certificates/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Rnd } from 'react-rnd';
import { 
    Award, LayoutTemplate, Printer, Save, Plus, Trash2, 
    FileText, Image as ImageIcon, CheckCircle2, AlertCircle, Users, Loader2, X, Search 
} from 'lucide-react';

const API_BASE = 'https://cfac.in';

const getImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    if (url.startsWith('/uploads')) return `${API_BASE}/api${url}`; 
    return url; 
};

export default function CertificateGenerator() {
  const [activeTab, setActiveTab] = useState('builder'); 
  const [mounted, setMounted] = useState(false);
  const [notification, setNotification] = useState(null);
  const [isFetchingRoster, setIsFetchingRoster] = useState(false);
  const [zoom, setZoom] = useState(0.5); 

  // =========================================================================
  // 1. TEMPLATE BUILDER STATE
  // =========================================================================
  const [blueprintMeta, setBlueprintMeta] = useState({ title: '', description: '' });
  const [bgImage, setBgImage] = useState('/Diploma Certificate.jpg');
  const [orientation, setOrientation] = useState('landscape');
  
  const canvasConfig = {
      landscape: { width: 1122, height: 793, css: 'w-[297mm] h-[210mm]' },
      portrait: { width: 793, height: 1122, css: 'w-[210mm] h-[297mm]' }
  };
  const activeCanvas = canvasConfig[orientation];

  const availableFields = [
      { id: 'student_name', label: 'Student Name', type: 'text' },
      { id: 'student_photo', label: 'Student Photo', type: 'image' },
      { id: 'school_name', label: 'School Name', type: 'text' },
      { id: 'course_name', label: 'Course / Stream', type: 'text' },
      { id: 'father_name', label: 'Father Name', type: 'text' },
      { id: 'registration_no', label: 'Reg No', type: 'text' },
      { id: 'division', label: 'Division / Grade', type: 'text' },
      { id: 'session', label: 'Academic Session', type: 'text' },
      { id: 'issue_date', label: 'Date of Issue', type: 'text' },
      { id: 'qr_code', label: 'QR Code', type: 'image' }
  ];

  const [selectedNewField, setSelectedNewField] = useState('student_name');
  const [elements, setElements] = useState([]);
  const [savedBlueprints, setSavedBlueprints] = useState([]);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState('');
  const [editingBlueprintId, setEditingBlueprintId] = useState(null);

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchBlueprints = async () => {
      try {
          const res = await fetch(`${API_BASE}/api/blueprints`);
          const data = await res.json();
          setSavedBlueprints(data || []);
      } catch (err) { console.error("Failed to fetch blueprints:", err); }
  };

  const handleImageUpload = async (e) => {
      const file = e.target.files[0];
      if (!file) return;

      setBgImage(URL.createObjectURL(file));

      const formData = new FormData();
      formData.append('school_file', file);

      try {
          const res = await fetch(`${API_BASE}/api/upload/school`, { method: 'POST', body: formData });
          const data = await res.json();
          if (data.photo_url) {
              setBgImage(`${API_BASE}/api${data.photo_url}`); 
              showNotification('success', 'Template uploaded securely to the server.');
          }
      } catch (err) {
          showNotification('error', 'Failed to upload background to server.');
      }
  };

  const addNewElement = () => {
      const fieldData = availableFields.find(f => f.id === selectedNewField);
      if (!fieldData) return;
      
      const newEl = {
          id: `${selectedNewField}_${Date.now()}`, label: selectedNewField, displayName: fieldData.label, type: fieldData.type,
          x: 250, y: 350, width: 300, fontSize: 24, color: '#0f172a', align: 'center', bold: true
      };
      setElements([...elements, newEl]);
  };

  const removeElement = (id) => setElements(elements.filter(el => el.id !== id));
  const updateElement = (id, newProps) => setElements(elements.map(el => el.id === id ? { ...el, ...newProps } : el));

  const resetBuilder = () => {
      setEditingBlueprintId(null);
      setBlueprintMeta({ title: '', description: '' });
      setElements([]);
      setBgImage('/Diploma Certificate.jpg');
      setOrientation('landscape');
  };

  const loadBlueprintForEdit = (bp) => {
      setEditingBlueprintId(bp.id);
      setBlueprintMeta({ title: bp.title, description: bp.description || '' });
      setOrientation(bp.orientation || 'landscape');
      setBgImage(bp.background_url);
      
      const canvasToUse = canvasConfig[bp.orientation || 'landscape'];
      const restoredElements = (bp.schema_data || []).map(el => ({
          ...el,
          x: (el.x_pct / 100) * canvasToUse.width,
          y: (el.y_pct / 100) * canvasToUse.height,
          width: (el.w_pct / 100) * canvasToUse.width,
      }));
      setElements(restoredElements);
      showNotification('success', `Loaded "${bp.title}" for editing.`);
  };

  const deleteBlueprint = async (id) => {
      if (!window.confirm("Are you sure you want to permanently delete this blueprint?")) return;
      try {
          const res = await fetch(`${API_BASE}/api/blueprints/${id}`, { method: 'DELETE' });
          if (res.ok) {
              showNotification('success', "Blueprint deleted successfully.");
              if (editingBlueprintId === id) resetBuilder();
              if (selectedBlueprintId === id.toString()) setSelectedBlueprintId('');
              fetchBlueprints();
          }
      } catch (err) { showNotification('error', "Failed to delete blueprint."); }
  };

  const saveTemplateConfig = async () => {
      if(!blueprintMeta.title) return showNotification('error', "Please provide a blueprint title before saving.");
      
      const percentageSchema = elements.map(el => ({
          ...el,
          x_pct: (el.x / activeCanvas.width) * 100, y_pct: (el.y / activeCanvas.height) * 100, w_pct: (el.width / activeCanvas.width) * 100,
      }));

      const payload = {
          title: blueprintMeta.title, description: blueprintMeta.description, orientation: orientation,
          background_url: bgImage, schema_data: percentageSchema, admin_name: 'Super Admin' 
      };

      try {
          const method = editingBlueprintId ? 'PUT' : 'POST';
          const url = editingBlueprintId ? `${API_BASE}/api/blueprints/${editingBlueprintId}` : `${API_BASE}/api/blueprints`;

          const res = await fetch(url, {
              method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          const result = await res.json();
          
          if (result.success) {
              showNotification('success', editingBlueprintId ? "Blueprint updated successfully." : "Blueprint saved to database successfully.");
              fetchBlueprints(); 
              resetBuilder();
          } else showNotification('error', result.error || "Failed to save blueprint.");
      } catch (err) { showNotification('error', "Network error while saving blueprint."); }
  };

  // =========================================================================
  // 2. ISSUE CERTIFICATES STATE (PRINT ENGINE)
  // =========================================================================
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  const [students, setStudents] = useState([]);
  const [previewStudent, setPreviewStudent] = useState(null); 
  const [previewSchema, setPreviewSchema] = useState([]);
  
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  const [printSettings, setPrintSettings] = useState({
      issueDate: new Date().toISOString().split('T')[0],
      divisionOverride: ''
  });

  useEffect(() => { 
      setMounted(true); 
      fetch(`${API_BASE}/api/schools`).then(r=>r.json()).then(setSchools).catch(()=>{});
      fetch(`${API_BASE}/api/streams`).then(r=>r.json()).then(setDbStreams).catch(()=>{});
      fetchBlueprints();
  }, []);

  useEffect(() => {
      const activeBlueprint = savedBlueprints.find(b => b.id.toString() === selectedBlueprintId);
      if (activeBlueprint && activeBlueprint.schema_data) {
          setPreviewSchema(JSON.parse(JSON.stringify(activeBlueprint.schema_data))); 
      } else {
          setPreviewSchema([]);
      }
  }, [selectedBlueprintId, previewStudent, savedBlueprints]);

  const updatePreviewElement = (id, newProps) => {
      setPreviewSchema(prev => prev.map(el => el.id === id ? { ...el, ...newProps } : el));
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  const loadRoster = async () => {
      if (!selectedSchool) return showNotification('error', 'Please select an institution first.');
      setIsFetchingRoster(true);
      setPreviewStudent(null);
      try {
          const res = await fetch(`${API_BASE}/api/students`);
          const data = await res.json();
          
          const schoolStudents = data.filter(s => {
              const matchSchool = s.school_code === selectedSchool;
              const matchActive = s.enrollment_status === 'Active';
              const matchStream = selectedStream ? s.stream === selectedStream : true;
              const matchCourse = selectedCourse ? s.class_grade === selectedCourse : true;
              return matchSchool && matchActive && matchStream && matchCourse;
          });

          setStudents(schoolStudents);
          
          if (schoolStudents.length === 0) showNotification('error', 'No active students found matching these filters.');
          else showNotification('success', `Fetched ${schoolStudents.length} students successfully.`);
      } catch (err) { showNotification('error', 'Failed to fetch student roster from database.'); } 
      finally { setIsFetchingRoster(false); }
  };

  const executePrint = () => {
      setShowPrintModal(false);
      setStudentsToPrint(printTarget);
      setTimeout(() => { window.print(); setTimeout(() => setStudentsToPrint([]), 500); }, 1500); 
  };

  const activeBlueprint = savedBlueprints.find(b => b.id.toString() === selectedBlueprintId);
  const printBgImage = activeBlueprint?.background_url || bgImage;
  const printSchema = activeBlueprint?.schema_data || [];
  const printOrientation = activeBlueprint?.orientation || 'landscape';
  const activePrintCanvas = canvasConfig[printOrientation];

  const getMappedContent = (el, student) => {
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student?.registration_no}`)}&margin=1`;
      switch(el.label) {
          case 'student_name': return student?.name || '[Student Name]';
          case 'school_name': return student?.school_name || student?.school_code || '[School Name]';
          case 'course_name': return student?.class_grade ? `${student.class_grade} (${student.stream || selectedStream})` : '[Course]';
          case 'father_name': return student?.father_name || '[Father Name]';
          case 'registration_no': return student?.registration_no || '[Reg No]';
          case 'division': return printSettings.divisionOverride || '[Division]';
          case 'session': return session;
          case 'issue_date': return new Date(printSettings.issueDate).toLocaleDateString('en-IN');
          case 'qr_code': return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/downloads/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function AdminDownloadHub() {
  const [files, setFiles] = useState([]);
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]); 
  
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  // Dropdown Toggles
  const [isSchoolOpen, setIsSchoolOpen] = useState(false);
  const [isStreamOpen, setIsStreamOpen] = useState(false);
  const [isCourseOpen, setIsCourseOpen] = useState(false);

  // Targeting States
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);
  const [selectedStreams, setSelectedStreams] = useState(['ALL']);
  const [selectedCourses, setSelectedCourses] = useState(['ALL']);

  const [formData, setFormData] = useState({ id: null, title: '', category: 'Study Material', publisher: 'CFAC' });

  useEffect(() => { 
      fetchDownloads(); fetchSchools(); fetchStreams();
  }, []);

  const fetchDownloads = async () => {
      setLoading(true);
      try { const res = await fetch('https://cfac.in/api/downloads'); if (res.ok) setFiles(await res.json()); } 
      catch (err) {} finally { setLoading(false); }
  };

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (err) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (err) {}
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = [...new Set(dbStreams.filter(s => selectedStreams.includes('ALL') || selectedStreams.includes(s.category)).map(s => s.name))];

  const toggleSelection = (item, selectedArray, setArray, isStreamToggle = false) => {
      if (item === 'ALL') {
          setArray(['ALL']);
          if (isStreamToggle) setSelectedCourses(['ALL']);
      } else {
          let current = selectedArray.filter(i => i !== 'ALL');
          if (current.includes(item)) current = current.filter(c => c !== item);
          else current.push(item);
          
          if (current.length === 0) {
              setArray(['ALL']);
              if (isStreamToggle) setSelectedCourses(['ALL']);
          } else {
              setArray(current);
              if (isStreamToggle && !selectedCourses.includes('ALL')) {
                  const validCourses = dbStreams.filter(s => current.includes(s.category)).map(s => s.name);
                  const nextCourses = selectedCourses.filter(c => validCourses.includes(c));
                  setSelectedCourses(nextCourses.length ? nextCourses : ['ALL']);
              }
          }
      }
  };

  const openNewForm = () => {
      setFormData({ id: null, title: '', category: 'Study Material', publisher: 'CFAC' });
      setSelectedSchools(['ALL']); setSelectedStreams(['ALL']); setSelectedCourses(['ALL']);
      setSelectedFile(null); setIsEditing(false); setShowForm(true);
  };

  const openEditForm = (file) => {
      let tSchools = ['ALL']; let tStreams = ['ALL']; let tCourses = ['ALL'];
      try { tSchools = JSON.parse(file.target_school); } catch(e){}
      try { tStreams = JSON.parse(file.target_stream); } catch(e){}
      try { tCourses = JSON.parse(file.target_course); } catch(e){}

      setFormData({ id: file.id, title: file.title, category: file.category, publisher: file.publisher || 'CFAC' });
      setSelectedSchools(tSchools); setSelectedStreams(tStreams); setSelectedCourses(tCourses);
      setSelectedFile(null); setIsEditing(true); setShowForm(true);
      setIsSchoolOpen(false); setIsStreamOpen(false); setIsCourseOpen(false);
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      if (!isEditing && !selectedFile) return alert("Please select a file to upload.");
      setUploading(true);
      
      const data = new FormData();
      data.append('title', formData.title);
      data.append('category', formData.category);
      data.append('publisher', formData.publisher);
      data.append('target_schools', JSON.stringify(selectedSchools));
      data.append('target_streams', JSON.stringify(selectedStreams));
      data.append('target_courses', JSON.stringify(selectedCourses));
      if (selectedFile) data.append('lesson_file', selectedFile);

      const url = isEditing ? `https://cfac.in/api/downloads/${formData.id}` : 'https://cfac.in/api/downloads';
      const method = isEditing ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, { method: method, body: data });
          if (res.ok) {
              fetchDownloads(); setShowForm(false); setSelectedFile(null);
          } else { 
              const errData = await res.json();
              alert(`Failed: ${errData.error}`); 
          }
      } catch (err) { alert("Network error during upload."); } finally { setUploading(false); }
  };

  const deleteDownload = async (id) => {
      if(!confirm("Delete this resource?")) return;
      await fetch(`https://cfac.in/api/downloads/${id}`, { method: 'DELETE' });
      fetchDownloads();
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/events/admin page events.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function AdminEventsManager() {
  const [events, setEvents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);

  const [formData, setFormData] = useState({
    id: null, title: '', start_date: '', end_date: '', venue: '', time: '', description: '', status: 'Active', publisher: 'CFAC'
  });

  useEffect(() => { fetchEvents(); fetchSchools(); }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://cfac.in/api/events');
      if (res.ok) setEvents(await res.json());
    } catch (err) {} finally { setLoading(false); }
  };

  const fetchSchools = async () => {
    try {
      const res = await fetch('https://cfac.in/api/schools');
      if (res.ok) setSchools(await res.json());
    } catch (err) {}
  };

  const toggleSchool = (code) => {
      if (code === 'ALL') { setSelectedSchools(['ALL']); } else {
          let current = selectedSchools.filter(s => s !== 'ALL');
          if (current.includes(code)) current = current.filter(c => c !== code);
          else current.push(code);
          setSelectedSchools(current.length === 0 ? ['ALL'] : current);
      }
  };

  const openNewForm = () => {
      setFormData({ id: null, title: '', start_date: '', end_date: '', venue: '', time: '', description: '', status: 'Active', publisher: 'CFAC' });
      setSelectedSchools(['ALL']); setSelectedFile(null); setIsEditing(false); setShowForm(true); setIsDropdownOpen(false);
  };

  const openEditForm = (event) => {
      let parsedSchools = ['ALL'];
      try { parsedSchools = JSON.parse(event.target_school); } catch(e) {}
      setFormData({
          id: event.id, title: event.title, start_date: event.start_date.split('T')[0], end_date: event.end_date.split('T')[0],
          venue: event.venue, time: event.time, description: event.description, status: event.status, publisher: event.publisher || 'CFAC'
      });
      setSelectedSchools(parsedSchools); setSelectedFile(null); setIsEditing(true); setShowForm(true); setIsDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    const data = new FormData();
    Object.keys(formData).forEach(key => { if(formData[key] !== null) data.append(key, formData[key]) });
    data.append('target_schools', JSON.stringify(selectedSchools)); 
    if (selectedFile) data.append('lesson_file', selectedFile);

    const url = isEditing ? `https://cfac.in/api/events/${formData.id}` : 'https://cfac.in/api/events';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, { method, body: data });
      if (res.ok) { fetchEvents(); setShowForm(false); } else { alert("Failed to save event."); }
    } catch (err) { alert("Network error."); } finally { setUploading(false); }
  };

  const updateStatus = async (id, currentStatus) => {
      const newStatus = currentStatus === 'Active' ? 'Completed' : 'Active';
      await fetch(`https://cfac.in/api/events/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) });
      fetchEvents();
  };

  const deleteEvent = async (id) => {
    if(!confirm("Delete this event entirely?")) return;
    await fetch(`https://cfac.in/api/events/${id}`, { method: 'DELETE' });
    fetchEvents();
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/events/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function AdminEventsManager() {
  const [events, setEvents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);

  const [formData, setFormData] = useState({
    id: null, title: '', start_date: '', end_date: '', venue: '', time: '', description: '', status: 'Active', publisher: 'CFAC'
  });

  useEffect(() => { fetchEvents(); fetchSchools(); }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://cfac.in/api/events');
      if (res.ok) setEvents(await res.json());
    } catch (err) {} finally { setLoading(false); }
  };

  const fetchSchools = async () => {
    try {
      const res = await fetch('https://cfac.in/api/schools');
      if (res.ok) setSchools(await res.json());
    } catch (err) {}
  };

  const toggleSchool = (code) => {
      if (code === 'ALL') { setSelectedSchools(['ALL']); } else {
          let current = selectedSchools.filter(s => s !== 'ALL');
          if (current.includes(code)) current = current.filter(c => c !== code);
          else current.push(code);
          setSelectedSchools(current.length === 0 ? ['ALL'] : current);
      }
  };

  const openNewForm = () => {
      setFormData({ id: null, title: '', start_date: '', end_date: '', venue: '', time: '', description: '', status: 'Active', publisher: 'CFAC' });
      setSelectedSchools(['ALL']); setSelectedFile(null); setIsEditing(false); setShowForm(true); setIsDropdownOpen(false);
  };

  const openEditForm = (event) => {
      let parsedSchools = ['ALL'];
      try { parsedSchools = JSON.parse(event.target_school); } catch(e) {}
      setFormData({
          id: event.id, title: event.title, start_date: event.start_date.split('T')[0], end_date: event.end_date.split('T')[0],
          venue: event.venue, time: event.time, description: event.description, status: event.status, publisher: event.publisher || 'CFAC'
      });
      setSelectedSchools(parsedSchools); setSelectedFile(null); setIsEditing(true); setShowForm(true); setIsDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    const data = new FormData();
    Object.keys(formData).forEach(key => { if(formData[key] !== null) data.append(key, formData[key]) });
    data.append('target_schools', JSON.stringify(selectedSchools)); 
    if (selectedFile) data.append('lesson_file', selectedFile);

    const url = isEditing ? `https://cfac.in/api/events/${formData.id}` : 'https://cfac.in/api/events';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, { method, body: data });
      if (res.ok) { fetchEvents(); setShowForm(false); } else { alert("Failed to save event."); }
    } catch (err) { alert("Network error."); } finally { setUploading(false); }
  };

  const updateStatus = async (id, currentStatus) => {
      const newStatus = currentStatus === 'Active' ? 'Completed' : 'Active';
      await fetch(`https://cfac.in/api/events/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) });
      fetchEvents();
  };

  const deleteEvent = async (id) => {
    if(!confirm("Delete this event entirely?")) return;
    await fetch(`https://cfac.in/api/events/${id}`, { method: 'DELETE' });
    fetchEvents();
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/exam-master/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function ExamMaster() {
  const [streamsDb, setStreamsDb] = useState([]);
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // NEW: State for the Internal Toggle
  const [isInternal, setIsInternal] = useState(false);

  const [formData, setFormData] = useState({
      subject_name: '',
      max_marks: '100',
      min_marks: '34'
  });

  useEffect(() => {
      const fetchStreams = async () => {
          try {
              const res = await fetch('https://cfac.in/api/streams');
              if (res.ok) setStreamsDb(await res.json());
          } catch (err) { console.error("Failed to load streams"); }
      };
      fetchStreams();
  }, []);

  useEffect(() => {
      if (selectedStream && selectedCourse) {
          fetchMappedSubjects();
      } else {
          setSubjects([]);
      }
  }, [selectedStream, selectedCourse]);

  const fetchMappedSubjects = async () => {
      setLoading(true);
      try {
          const res = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (res.ok) setSubjects(await res.json());
      } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleAddSubject = async (e) => {
      e.preventDefault();
      if (!selectedStream || !selectedCourse) return alert("Please select a Stream and Course first.");
      
      setSaving(true);
      
      // MAGIC LOGIC: Automatically tags the subject if the checkbox is ticked!
      const finalSubjectName = isInternal ? `${formData.subject_name.trim()} (Internal)` : formData.subject_name.trim();

      const payload = {
          stream: selectedStream,
          course: selectedCourse,
          subject_name: finalSubjectName,
          max_marks: formData.max_marks,
          min_marks: formData.min_marks,
          order_index: subjects.length 
      };

      try {
          const res = await fetch('https://cfac.in/api/exam-subjects', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          if (res.ok) {
              fetchMappedSubjects();
              setFormData({ ...formData, subject_name: '' }); 
              setIsInternal(false); // Reset toggle
          } else {
              alert("Failed to map subject.");
          }
      } catch (err) { alert("Network error."); } finally { setSaving(false); }
  };

  const deleteSubject = async (id) => {
      if(!confirm("Remove this subject from the course? This will not delete existing student marks, but will remove it from future marksheets.")) return;
      try {
          await fetch(`https://cfac.in/api/exam-subjects/${id}`, { method: 'DELETE' });
          fetchMappedSubjects();
      } catch (err) { console.error(err); }
  };

  const uniqueStreams = [...new Set(streamsDb.map(s => s.category).filter(Boolean))];
  const availableCourses = streamsDb.filter(s => s.category === selectedStream).map(s => s.name);

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/fee-approvals/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function FeeManagementDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null); // <-- NEW STATE FOR REJECT
  const [filter, setFilter] = useState('Processing'); // 'Processing', 'Paid', 'Pending'

  useEffect(() => {
    fetchInvoices();
  }, [filter]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const studentsRes = await fetch('https://cfac.in/api/students');
      const studentsData = await studentsRes.json();
      
      let allInvoices = [];
      
      for (const student of studentsData) {
          const invRes = await fetch(`https://cfac.in/api/invoices/${student.registration_no}`);
          if (invRes.ok) {
              const invData = await invRes.json();
              const enrichedInvoices = invData.map(inv => ({
                  ...inv,
                  student_name: student.name,
                  school_name: student.school_name || student.school_code
              }));
              allInvoices = [...allInvoices, ...enrichedInvoices];
          }
      }
      
      allInvoices.sort((a, b) => new Date(b.id) - new Date(a.id));
      setInvoices(allInvoices);
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePayment = async (invoiceId) => {
      if(!confirm("Are you sure you have verified this payment in your bank account? This will send an official receipt to the student.")) return;
      
      setApprovingId(invoiceId);
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/approve`, {
              method: 'PUT'
          });
          
          if (res.ok) {
              fetchInvoices();
          } else {
              alert("Failed to approve payment. Please check server logs.");
          }
      } catch (err) {
          console.error(err);
          alert("Network error.");
      } finally {
          setApprovingId(null);
      }
  };

  // --- NEW: REJECT PAYMENT FUNCTION ---
  const handleRejectPayment = async (invoiceId) => {
      if(!confirm("Are you sure you want to REJECT this payment? The fee will be sent back to the student's portal as 'Unpaid Dues'.")) return;
      
      setRejectingId(invoiceId);
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/reject`, {
              method: 'PUT'
          });
          
          if (res.ok) {
              fetchInvoices();
          } else {
              alert("Failed to reject payment. Please check server logs.");
          }
      } catch (err) {
          console.error(err);
          alert("Network error.");
      } finally {
          setRejectingId(null);
      }
  };

  const filteredInvoices = invoices.filter(inv => inv.status === filter);

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/fees/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function FeeManagementDashboard() {
  const [feeStructures, setFeeStructures] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [viewSchoolFilter, setViewSchoolFilter] = useState('');

  const [formConfig, setFormConfig] = useState({
      school_code: '',
      target_courses: [] 
  });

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
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
        const [feesRes, schoolsRes] = await Promise.all([
            fetch('https://cfac.in/api/fee-structures?t=' + new Date().getTime(), { headers: { 'Cache-Control': 'no-cache' } }),
            fetch('https://cfac.in/api/schools')
        ]);
        
        if (feesRes.ok) {
            const rawFees = await feesRes.json();
            
            // =========================================================================
            // THE AUTO-HEALER: Silently cleans Database Duplicates (Turns 22 back to 11)
            // =========================================================================
            const cleanedFeesMap = {};
            rawFees.forEach(fee => {
                const uniqueKey = `${fee.school_code}_${fee.stream_name}_${fee.course_name}_${fee.fee_category}`;
                cleanedFeesMap[uniqueKey] = fee; // Overwrites duplicates with the single newest entry
            });
            setFeeStructures(Object.values(cleanedFeesMap));
        }

        if (schoolsRes.ok) setSchools(await schoolsRes.json());
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const selectedSchool = schools.find(s => s.code === formConfig.school_code);
  
  let availableCourses = [];
  if (selectedSchool && selectedSchool.courses_offered) {
      let raw = selectedSchool.courses_offered;
      while (typeof raw === 'string') {
          try { raw = JSON.parse(raw); } catch(e) { break; }
      }
      if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
          try {
              let rebuiltString = raw.join(''); 
              raw = JSON.parse(rebuiltString);
          } catch(e) {}
      }
      if (Array.isArray(raw)) {
          availableCourses = raw.filter(c => typeof c === 'string' && c.length > 2);
      }
  }

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableCourses.length) setFormConfig(prev => ({...prev, target_courses: []}));
      else setFormConfig(prev => ({...prev, target_courses: availableCourses}));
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

  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          const key = `${fee.school_code}|||${fee.stream_name}|||${fee.course_name}|||${fee.school_name || fee.school_code}`;
          if (!courseFeesMap[key]) courseFeesMap[key] = [];
          courseFeesMap[key].push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(key => {
          const fees = courseFeesMap[key];
          const [school_code, stream_name, course_name, school_name] = key.split('|||');

          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###');

          const masterKey = `${school_code}___${signature}`;

          if (!smartGroups[masterKey]) {
              smartGroups[masterKey] = {
                  idKey: masterKey,
                  school_code,
                  school_name,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[masterKey].courses.push({ stream_name, course_name });
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  const handleEditMaster = (group) => {
      const target_courses = group.courses.map(c => `${c.stream_name} - ${c.course_name}`);
      
      setFormConfig({
          school_code: group.school_code,
          target_courses: target_courses
      });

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
      if(window.confirm(`Delete the Fee Master configuration for these ${group.courses.length} course(s) in ${group.school_name}?`)) {
          try {
              const target_courses = group.courses.map(c => `${c.stream_name} - ${c.course_name}`);
              const res = await fetch(`https://cfac.in/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ school_code: group.school_code, target_courses })
              });
              if (res.ok) fetchData();
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, amount: feeSetup[category].amount, due_date: feeSetup[category].due_date, description: feeSetup[category].description
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ fee_category: f.category.trim(), amount: f.amount, due_date: f.due_date, description: f.description });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: formConfig.school_code,
        target_courses: formConfig.target_courses,
        fees: finalFeesArray
    };

    try {
      const response = await fetch('https://cfac.in/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        alert(`Successfully applied fee rules to ${formConfig.target_courses.length} course(s)!`);
        setShowForm(false);
        setFeeSetup({});
        setCustomFees([]);
        setFormConfig({ school_code: '', target_courses: [] });
        fetchData(); 
      } else {
        alert('Failed to save fee structure.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  const displayGroups = viewSchoolFilter ? groupedFeeMasters.filter(g => g.school_code === viewSchoolFilter) : groupedFeeMasters;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/fees/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function FeeManagementDashboard() {
  const [feeStructures, setFeeStructures] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [viewSchoolFilter, setViewSchoolFilter] = useState('');

  const [formConfig, setFormConfig] = useState({
      school_code: '',
      target_courses: [] 
  });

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
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
        const [feesRes, schoolsRes] = await Promise.all([
            fetch('https://cfac.in/api/fee-structures?t=' + new Date().getTime(), { headers: { 'Cache-Control': 'no-cache' } }),
            fetch('https://cfac.in/api/schools')
        ]);
        
        if (feesRes.ok) {
            const rawFees = await feesRes.json();
            
            // =========================================================================
            // THE AUTO-HEALER: Silently cleans Database Duplicates (Turns 22 back to 11)
            // =========================================================================
            const cleanedFeesMap = {};
            rawFees.forEach(fee => {
                const uniqueKey = `${fee.school_code}_${fee.stream_name}_${fee.course_name}_${fee.fee_category}`;
                cleanedFeesMap[uniqueKey] = fee; // Overwrites duplicates with the single newest entry
            });
            setFeeStructures(Object.values(cleanedFeesMap));
        }

        if (schoolsRes.ok) setSchools(await schoolsRes.json());
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const selectedSchool = schools.find(s => s.code === formConfig.school_code);
  
  let availableCourses = [];
  if (selectedSchool && selectedSchool.courses_offered) {
      let raw = selectedSchool.courses_offered;
      while (typeof raw === 'string') {
          try { raw = JSON.parse(raw); } catch(e) { break; }
      }
      if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
          try {
              let rebuiltString = raw.join(''); 
              raw = JSON.parse(rebuiltString);
          } catch(e) {}
      }
      if (Array.isArray(raw)) {
          availableCourses = raw.filter(c => typeof c === 'string' && c.length > 2);
      }
  }

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableCourses.length) setFormConfig(prev => ({...prev, target_courses: []}));
      else setFormConfig(prev => ({...prev, target_courses: availableCourses}));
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

  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          const key = `${fee.school_code}|||${fee.stream_name}|||${fee.course_name}|||${fee.school_name || fee.school_code}`;
          if (!courseFeesMap[key]) courseFeesMap[key] = [];
          courseFeesMap[key].push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(key => {
          const fees = courseFeesMap[key];
          const [school_code, stream_name, course_name, school_name] = key.split('|||');

          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###');

          const masterKey = `${school_code}___${signature}`;

          if (!smartGroups[masterKey]) {
              smartGroups[masterKey] = {
                  idKey: masterKey,
                  school_code,
                  school_name,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[masterKey].courses.push({ stream_name, course_name });
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  const handleEditMaster = (group) => {
      const target_courses = group.courses.map(c => `${c.stream_name} - ${c.course_name}`);
      
      setFormConfig({
          school_code: group.school_code,
          target_courses: target_courses
      });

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
      if(window.confirm(`Delete the Fee Master configuration for these ${group.courses.length} course(s) in ${group.school_name}?`)) {
          try {
              const target_courses = group.courses.map(c => `${c.stream_name} - ${c.course_name}`);
              const res = await fetch(`https://cfac.in/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ school_code: group.school_code, target_courses })
              });
              if (res.ok) fetchData();
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, amount: feeSetup[category].amount, due_date: feeSetup[category].due_date, description: feeSetup[category].description
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ fee_category: f.category.trim(), amount: f.amount, due_date: f.due_date, description: f.description });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: formConfig.school_code,
        target_courses: formConfig.target_courses,
        fees: finalFeesArray
    };

    try {
      const response = await fetch('https://cfac.in/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        alert(`Successfully applied fee rules to ${formConfig.target_courses.length} course(s)!`);
        setShowForm(false);
        setFeeSetup({});
        setCustomFees([]);
        setFormConfig({ school_code: '', target_courses: [] });
        fetchData(); 
      } else {
        alert('Failed to save fee structure.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  const displayGroups = viewSchoolFilter ? groupedFeeMasters.filter(g => g.school_code === viewSchoolFilter) : groupedFeeMasters;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/forms/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaWpforms, FaCheckDouble, FaPlus, FaCogs, FaTrash, FaSave, FaEye, FaCheckCircle, FaTimesCircle, FaCopy, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';

export default function FormsManager() {
    const [activeTab, setActiveTab] = useState('inbox'); 
    
    const [applications, setApplications] = useState([]);
    const [activeForms, setActiveForms] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [viewingApp, setViewingApp] = useState(null);
    const [isProcessingAction, setIsProcessingAction] = useState(false);
    
    const [walkthroughs, setWalkthroughs] = useState([]);

    // 1. ADDED: termsText to initial state
    const [formConfig, setFormConfig] = useState({
        id: '', title: '', description: '', requiresPayment: false, feeAmount: 0, fields: [], termsText: ''
    });

    async function fetchActiveForms() {
        try {
            const res = await fetch('https://cfac.in/api/forms/schemas');
            if (res.ok) setActiveForms(await res.json());
        } catch (e) {}
    }

    async function fetchApplications() {
        try {
            const res = await fetch('https://cfac.in/api/applications');
            if (res.ok) setApplications(await res.json());
        } catch (e) {}
    }

    async function fetchWalkthroughs() {
        try {
            const res = await fetch('https://cfac.in/api/walkthrough-requests');
            if (res.ok) setWalkthroughs(await res.json());
        } catch (e) { console.error("Failed to fetch walkthroughs", e); }
    }

    useEffect(() => {
        fetchActiveForms();
        fetchApplications();
        fetchWalkthroughs(); 
    }, []);

    const handleWalkthroughStatus = async (id, newStatus) => {
        if (!confirm(`Mark this lead as ${newStatus}?`)) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/walkthrough-requests/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if(res.ok) fetchWalkthroughs();
        } catch (e) { console.error(e); } 
        finally { setIsProcessingAction(false); }
    };

    const handleApprove = async (id) => {
        if (!confirm("Approve this application? If it is a School Registration, this will automatically generate their portal credentials and email them.")) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/applications/${id}/approve`, { method: 'PUT' });
            const data = await res.json();
            if(data.success) {
                alert(data.message || "Approved Successfully!");
                setViewingApp(null);
                fetchApplications(); 
            } else {
                alert(data.error || "Failed to approve.");
            }
        } catch (e) { alert("Failed to process approval. Check console."); console.error(e); } 
        finally { setIsProcessingAction(false); }
    };

    const handleReject = async (id) => {
        if (!confirm("Are you sure you want to reject this application?")) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/applications/${id}/reject`, { method: 'PUT' });
            if(res.ok) {
                setViewingApp(null);
                fetchApplications();
            }
        } catch (e) {} finally { setIsProcessingAction(false); }
    };

    const addField = () => setFormConfig(prev => ({ ...prev, fields: [...prev.fields, { uid: Date.now(), step: 1, label: '', type: 'text', required: false, options: '' }] }));
    const updateField = (uid, key, value) => setFormConfig(prev => ({ ...prev, fields: prev.fields.map(f => f.uid === uid ? { ...f, [key]: value } : f) }));
    const removeField = (uid) => setFormConfig(prev => ({ ...prev, fields: prev.fields.filter(f => f.uid !== uid) }));

    const saveDynamicForm = async () => {
        if (!formConfig.title || !formConfig.id) return alert("Title and Custom URL Slug are required.");
        setIsLoading(true);
        try {
            const response = await fetch('https://cfac.in/api/forms/schemas/create', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: formConfig.id.toLowerCase().replace(/\s+/g, '-'), 
                    title: formConfig.title, 
                    description: formConfig.description,
                    requires_payment: formConfig.requiresPayment, 
                    fee_amount: formConfig.feeAmount, 
                    // 2. ADDED: Wrapped schema_data to include fields AND termsText
                    schema_data: { 
                        fields: formConfig.fields, 
                        termsText: formConfig.termsText 
                    }
                })
            });
            if (response.ok) {
                alert("Form Deployed Successfully!");
                fetchActiveForms(); setActiveTab('active');
                // Reset state including termsText
                setFormConfig({ id: '', title: '', description: '', requiresPayment: false, feeAmount: 0, fields: [], termsText: '' });
            } else alert("Error saving form. URL Slug might already exist.");
        } catch (error) {} finally { setIsLoading(false); }
    };

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/forms/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaWpforms, FaCheckDouble, FaPlus, FaCogs, FaTrash, FaSave, FaEye, FaCheckCircle, FaTimesCircle, FaCopy, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';

export default function FormsManager() {
    const [activeTab, setActiveTab] = useState('inbox'); 
    
    const [applications, setApplications] = useState([]);
    const [activeForms, setActiveForms] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [viewingApp, setViewingApp] = useState(null);
    const [isProcessingAction, setIsProcessingAction] = useState(false);
    
    const [walkthroughs, setWalkthroughs] = useState([]);

    // 1. ADDED: termsText to initial state
    const [formConfig, setFormConfig] = useState({
        id: '', title: '', description: '', requiresPayment: false, feeAmount: 0, fields: [], termsText: ''
    });

    async function fetchActiveForms() {
        try {
            const res = await fetch('https://cfac.in/api/forms/schemas');
            if (res.ok) setActiveForms(await res.json());
        } catch (e) {}
    }

    async function fetchApplications() {
        try {
            const res = await fetch('https://cfac.in/api/applications');
            if (res.ok) setApplications(await res.json());
        } catch (e) {}
    }

    async function fetchWalkthroughs() {
        try {
            const res = await fetch('https://cfac.in/api/walkthrough-requests');
            if (res.ok) setWalkthroughs(await res.json());
        } catch (e) { console.error("Failed to fetch walkthroughs", e); }
    }

    useEffect(() => {
        fetchActiveForms();
        fetchApplications();
        fetchWalkthroughs(); 
    }, []);

    const handleWalkthroughStatus = async (id, newStatus) => {
        if (!confirm(`Mark this lead as ${newStatus}?`)) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/walkthrough-requests/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if(res.ok) fetchWalkthroughs();
        } catch (e) { console.error(e); } 
        finally { setIsProcessingAction(false); }
    };

    const handleApprove = async (id) => {
        if (!confirm("Approve this application? If it is a School Registration, this will automatically generate their portal credentials and email them.")) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/applications/${id}/approve`, { method: 'PUT' });
            const data = await res.json();
            if(data.success) {
                alert(data.message || "Approved Successfully!");
                setViewingApp(null);
                fetchApplications(); 
            } else {
                alert(data.error || "Failed to approve.");
            }
        } catch (e) { alert("Failed to process approval. Check console."); console.error(e); } 
        finally { setIsProcessingAction(false); }
    };

    const handleReject = async (id) => {
        if (!confirm("Are you sure you want to reject this application?")) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/applications/${id}/reject`, { method: 'PUT' });
            if(res.ok) {
                setViewingApp(null);
                fetchApplications();
            }
        } catch (e) {} finally { setIsProcessingAction(false); }
    };

    const addField = () => setFormConfig(prev => ({ ...prev, fields: [...prev.fields, { uid: Date.now(), step: 1, label: '', type: 'text', required: false, options: '' }] }));
    const updateField = (uid, key, value) => setFormConfig(prev => ({ ...prev, fields: prev.fields.map(f => f.uid === uid ? { ...f, [key]: value } : f) }));
    const removeField = (uid) => setFormConfig(prev => ({ ...prev, fields: prev.fields.filter(f => f.uid !== uid) }));

    const saveDynamicForm = async () => {
        if (!formConfig.title || !formConfig.id) return alert("Title and Custom URL Slug are required.");
        setIsLoading(true);
        try {
            const response = await fetch('https://cfac.in/api/forms/schemas/create', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: formConfig.id.toLowerCase().replace(/\s+/g, '-'), 
                    title: formConfig.title, 
                    description: formConfig.description,
                    requires_payment: formConfig.requiresPayment, 
                    fee_amount: formConfig.feeAmount, 
                    // 2. ADDED: Wrapped schema_data to include fields AND termsText
                    schema_data: { 
                        fields: formConfig.fields, 
                        termsText: formConfig.termsText 
                    }
                })
            });
            if (response.ok) {
                alert("Form Deployed Successfully!");
                fetchActiveForms(); setActiveTab('active');
                // Reset state including termsText
                setFormConfig({ id: '', title: '', description: '', requiresPayment: false, feeAmount: 0, fields: [], termsText: '' });
            } else alert("Error saving form. URL Slug might already exist.");
        } catch (error) {} finally { setIsLoading(false); }
    };

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/gateway-approvals/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function GatewayManagement() {
    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    useEffect(() => {
        fetchSchools();
    }, []);

    const fetchSchools = async () => {
        setLoading(true);
        try {
            const res = await fetch('https://cfac.in/api/schools');
            const data = await res.json();
            
            // Process the raw features_config string into objects for easier filtering
            const processedData = data.map(sch => {
                let features = {};
                try { features = typeof sch.features_config === 'string' ? JSON.parse(sch.features_config) : (sch.features_config || {}); } catch(e){}
                return { ...sch, parsedFeatures: features };
            });
            
            setSchools(processedData);
        } catch (err) {
            console.error("Failed to load gateway data.");
        } finally {
            setLoading(false);
        }
    };

    const updateCustomGatewayStatus = async (school, newStatus) => {
        setProcessingId(school.id);
        const updatedFeatures = {
            ...school.parsedFeatures,
            custom_gateway_request: {
                ...school.parsedFeatures.custom_gateway_request,
                status: newStatus
            }
        };

        try {
            await fetch(`https://cfac.in/api/schools/${school.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...school, features_config: JSON.stringify(updatedFeatures) })
            });
            fetchSchools();
        } catch (err) {
            alert("Failed to update status.");
        } finally {
            setProcessingId(null);
        }
    };

    const revokeRazorpayAccess = async (school) => {
        if (!window.confirm(`Are you sure you want to disconnect Razorpay for ${school.name}? This will instantly stop automated payments.`)) return;
        
        setProcessingId(school.id);
        try {
            await fetch(`https://cfac.in/api/schools/${school.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...school, razorpay_key: null }) // Clears the key
            });
            fetchSchools();
        } catch (err) {
            alert("Failed to revoke access.");
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/grading-master/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function GradingMaster() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
      rule_type: 'Grade',
      name: '',
      min_percent: '',
      max_percent: ''
  });

  useEffect(() => { fetchRules(); }, []);

  const fetchRules = async () => {
      setLoading(true);
      try {
          const res = await fetch('https://cfac.in/api/grading-rules');
          if (res.ok) setRules(await res.json());
      } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleAddRule = async (e) => {
      e.preventDefault();
      setSaving(true);

      try {
          const res = await fetch('https://cfac.in/api/grading-rules', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(formData)
          });
          if (res.ok) {
              fetchRules();
              setFormData({ ...formData, name: '', min_percent: '', max_percent: '' });
          } else { alert("Failed to add rule."); }
      } catch (err) { alert("Network error."); } finally { setSaving(false); }
  };

  const deleteRule = async (id) => {
      if(!confirm("Remove this grading rule? The system will no longer assign this grade automatically.")) return;
      try {
          await fetch(`https://cfac.in/api/grading-rules/${id}`, { method: 'DELETE' });
          fetchRules();
      } catch (err) { console.error(err); }
  };

  const gradeRules = rules.filter(r => r.rule_type === 'Grade');
  const divisionRules = rules.filter(r => r.rule_type === 'Division');

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/id-cards/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function IDCardGenerator() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);
  const [studentsToPrint, setStudentsToPrint] = useState([]); 

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      setLoading(true); setHasLoaded(false); 
      try {
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === selectedSchool && s.stream === selectedStream && s.class_grade === selectedCourse
              );
              setStudents(filtered);
          }
      } catch (err) { console.error(err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const executePrint = (studentList) => {
      setStudentsToPrint(studentList);
      setTimeout(() => {
          window.print();
          setTimeout(() => setStudentsToPrint([]), 500); 
      }, 1500); 
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // Helper for dynamic image URLs
  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `https://cfac.in/api${url}`) : null;

// =========================================================================
  // PREMIUM CR80 PORTRAIT ID CARD TEMPLATE (54mm x 86mm)
  // =========================================================================
  const pdfIDCards = (
      <div id="print-portal" className="print-only bg-white w-full flex flex-wrap justify-start content-start gap-[8mm] p-[8mm] z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student) => {
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              
              // Fallback variables - Explicitly checking contact_phone
              const studentAddress = student.address || student.city || activeSchoolData?.city || '-';
              const studentPhone = student.contact_phone || student.mobile_no || student.phone || student.contact || '-';

              return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/layout - Copy.js
--------------------------------------------------

"use client";
import React, { useEffect, useState } from 'react';

export default function DashboardLayout({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Security Check: Make sure they have the VIP Pass!
  useEffect(() => {
    const token = localStorage.getItem('cfac_token');
    const userData = localStorage.getItem('cfac_user');

    if (!token || !userData) {
      window.location.href = '/'; // Kick them back to login if no pass
    } else {
      setUser(JSON.parse(userData));
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('cfac_token');
    localStorage.removeItem('cfac_user');
    window.location.href = '/';
  };

  if (loading) {
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/layout.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);

  // --- PASSWORD CHANGE MODAL STATE ---
  const [isPwdModalOpen, setIsPwdModalOpen] = useState(false);
  const [pwdStep, setPwdStep] = useState(1); 
  const [pwdData, setPwdData] = useState({ newPassword: '', confirmPassword: '', otp: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMessage, setPwdMessage] = useState({ type: '', text: '' });
  const [maskedEmail, setMaskedEmail] = useState('');

  // =======================================================================
  // INVISIBLE TELEMETRY OBSERVER (THE BULLETPROOF UNLOAD ENGINE)
  // =======================================================================
  useEffect(() => {
      if (!user) return; 
      
      const entryTime = Date.now();
      const currentPath = pathname;
      let hasLogged = false;

      const logActivity = () => {
          if (hasLogged) return;
          
          const timeSpentSeconds = Math.floor((Date.now() - entryTime) / 1000);
          
          // Only log if they stayed on the page for more than 3 seconds
          if (timeSpentSeconds > 3) {
              hasLogged = true; // Prevent duplicate firing
              const minutes = Math.floor(timeSpentSeconds / 60);
              const seconds = timeSpentSeconds % 60;
              const timeString = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
              let moduleName = currentPath === '/dashboard' ? 'Executive Overview' : currentPath.split('/').pop().replace('-', ' ');

              // THE FIX: Use URLSearchParams to bypass CORS preflights during page unload!
              const payload = new URLSearchParams();
              payload.append('admin_name', user.name || user.full_name || 'Admin');
              payload.append('admin_email', user.email || 'System');
              payload.append('action_type', 'Module Telemetry');
              payload.append('details', `Monitored Activity: Spent ${timeString} actively viewing the [${moduleName.toUpperCase()}] module.`);

              fetch('https://cfac.in/api/admin-logs', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                  keepalive: true, // Guarantees execution during unload
                  body: payload
              }).catch(e => console.error(e));
          }
      };

      // Trigger perfectly when clicking <a> tags, closing tabs, or refreshing
      window.addEventListener('beforeunload', logActivity);

      // Trigger if React unmounts naturally
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/lesson-plans/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// The REAL React-Quill imports for your Windows PC
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });
import 'react-quill-new/dist/quill.snow.css'; 

export default function LessonPlanCreator() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  const [formData, setFormData] = useState({
    stream: 'Art & Craft', course_name: '', week_number: '1', topic: '',
    general_objectives: '', teaching_method: '', previous_knowledge: '',
    material_required: '', procedure: '', comprehensive_question: '', homework: '', video_link: ''
  });

  const [customField, setCustomField] = useState({ title: '', content: '' });

  // NEW: State for Multiple Photos & Compressor
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    const fetchStreams = async () => {
      try {
        const response = await fetch('https://cfac.in/api/streams');
        if (response.ok) {
          const data = await response.json();
          const courseNames = data.map(stream => stream.name);
          setCourses(courseNames);
          if (courseNames.length > 0) {
            setFormData(prev => ({ ...prev, course_name: courseNames[0] }));
          }
        }
      } catch (error) {
        console.error("Error fetching streams", error);
      }
    };
    fetchStreams();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleQuillChange = (value, fieldName) => setFormData({ ...formData, [fieldName]: value });
  const handleCustomQuillChange = (value) => setCustomField({ ...customField, content: value });

  // =======================================================================
  // 📸 SMART INBUILT IMAGE COMPRESSOR
  // =======================================================================
  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200; 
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
          }, 'image/jpeg', 0.7); 
        };
      };
    });
  };

  const handleMultipleFileChange = async (e) => {
    setIsCompressing(true);
    const files = Array.from(e.target.files);
    const compressedFiles = [];

    for (let file of files) {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file);
        compressedFiles.push(compressed);
      } else {
        compressedFiles.push(file); // Leave PDFs untouched
      }
    }
    
    setSelectedFiles(compressedFiles);
    setIsCompressing(false);
  };

  const hasContent = (htmlString) => {
      if (!htmlString) return false;
      return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    // 👉 AUDIT TRAIL: Get logged in admin
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    const adminName = currentUser.name || currentUser.full_name || 'Admin';
    const adminEmail = currentUser.email || 'System';

    const submitData = new FormData();
    
    // Inject Audit Trail
    submitData.append('admin_name', adminName);
    submitData.append('admin_email', adminEmail);

    Object.keys(formData).forEach(key => {
        if (key === 'procedure') {
            let finalProcedure = formData.procedure;
            if (customField.title || hasContent(customField.content)) {
                finalProcedure += `<br><br><h3 style="color: #1e3a8a; font-weight: bold; text-transform: uppercase; font-size: 14px;">${customField.title || 'Additional Information'}</h3><div>${customField.content}</div>`;
            }
            submitData.append(key, finalProcedure);
        } else {
            submitData.append(key, formData[key] || '');
        }
    });
    
    // NEW: Append multiple compressed files safely
    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const response = await fetch('https://cfac.in/api/lesson-plans', {
        method: 'POST', body: submitData,
      });

      if (response.ok) {
        setMessage({ text: 'Lesson Plan successfully created!', type: 'success' });
        setFormData({
          ...formData, week_number: String(Number(formData.week_number) + 1),
          topic: '', general_objectives: '', teaching_method: '', previous_knowledge: '',
          material_required: '', procedure: '', comprehensive_question: '', homework: '', video_link: ''
        });
        setCustomField({ title: '', content: '' }); 
        setSelectedFiles([]);
        document.getElementById('fileInput').value = '';
        window.scrollTo(0,0);
      } else {
        const errorText = await response.text();
        console.error("Server Error Details:", errorText);
        try {
            const errorData = JSON.parse(errorText);
            setMessage({ text: `Database Error: ${errorData.error || 'Failed to save lesson.'}`, type: 'error' });
        } catch(err) {
            setMessage({ text: `Server Error. Please check F12 Console. Details: ${errorText.substring(0, 60)}...`, type: 'error' });
        }
      }
    } catch (error) {
      console.error(error);
      setMessage({ text: 'Network/Server connection error. Is the backend running?', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const quillModules = {
    toolbar: [['bold', 'italic', 'underline'], [{ 'list': 'ordered'}, { 'list': 'bullet' }], ['clean']]
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/lesson-plans/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';

// The REAL React-Quill imports for your Windows PC
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });
import 'react-quill-new/dist/quill.snow.css'; 

export default function LessonPlanCreator() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  // 1. FORMDATA: Stripped down to only the core metadata
  const [formData, setFormData] = useState({
    stream: 'Art & Craft', course_name: '', week_number: '1', topic: '', video_link: ''
  });

  // 2. NEW DYNAMIC SECTIONS STATE: This replaces all the hardcoded fields
  const [sections, setSections] = useState([
    { id: Date.now(), title: 'General Objectives', content: '' },
    { id: Date.now() + 1, title: 'Procedure', content: '' }
  ]);

  // State for Multiple Photos & Compressor
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);

  useEffect(() => {
    const fetchStreams = async () => {
      try {
        const response = await fetch('https://cfac.in/api/streams');
        if (response.ok) {
          const data = await response.json();
          const courseNames = data.map(stream => stream.name);
          setCourses(courseNames);
          if (courseNames.length > 0) {
            setFormData(prev => ({ ...prev, course_name: courseNames[0] }));
          }
        }
      } catch (error) {
        console.error("Error fetching streams", error);
      }
    };
    fetchStreams();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // =======================================================================
  // 🚀 DYNAMIC FIELD HANDLERS
  // =======================================================================
  const addSection = () => {
    setSections([...sections, { id: Date.now(), title: '', content: '' }]);
  };

  const removeSection = (id) => {
    setSections(sections.filter(section => section.id !== id));
  };

  const updateSectionTitle = (id, newTitle) => {
    setSections(sections.map(section => section.id === id ? { ...section, title: newTitle } : section));
  };

  const updateSectionContent = (id, newContent) => {
    setSections(sections.map(section => section.id === id ? { ...section, content: newContent } : section));
  };

  // =======================================================================
  // 📸 SMART INBUILT IMAGE COMPRESSOR
  // =======================================================================
  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200; 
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
          }, 'image/jpeg', 0.7); 
        };
      };
    });
  };

  const handleMultipleFileChange = async (e) => {
    setIsCompressing(true);
    const files = Array.from(e.target.files);
    const compressedFiles = [];

    for (let file of files) {
      if (file.type.startsWith('image/')) {
        const compressed = await compressImage(file);
        compressedFiles.push(compressed);
      } else {
        compressedFiles.push(file); // Leave PDFs untouched
      }
    }
    
    setSelectedFiles(compressedFiles);
    setIsCompressing(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    // 🔒 AUDIT TRAIL: Get logged in admin
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    const adminName = currentUser.name || currentUser.full_name || 'Admin';
    const adminEmail = currentUser.email || 'System';

    const submitData = new FormData();
    
    // Inject Audit Trail
    submitData.append('admin_name', adminName);
    submitData.append('admin_email', adminEmail);

    // Append standard form data
    Object.keys(formData).forEach(key => {
        submitData.append(key, formData[key] || '');
    });
    
    // 🚀 NEW: Compress the entire dynamic array into a single JSON string and send it
    submitData.append('dynamic_sections', JSON.stringify(sections));

    // Append multiple compressed files safely
    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const response = await fetch('https://cfac.in/api/lesson-plans', {
        method: 'POST', body: submitData,
      });

      if (response.ok) {
        setMessage({ text: 'Lesson Plan successfully created!', type: 'success' });
        // Reset everything for the next week
        setFormData({
          ...formData, week_number: String(Number(formData.week_number) + 1),
          topic: '', video_link: ''
        });
        // Reset to default two blocks
        setSections([
            { id: Date.now(), title: 'General Objectives', content: '' },
            { id: Date.now() + 1, title: 'Procedure', content: '' }
        ]);
        setSelectedFiles([]);
        document.getElementById('fileInput').value = '';
        window.scrollTo(0,0);
      } else {
        const errorText = await response.text();
        console.error("Server Error Details:", errorText);
        try {
            const errorData = JSON.parse(errorText);
            setMessage({ text: `Database Error: ${errorData.error || 'Failed to save lesson.'}`, type: 'error' });
        } catch(err) {
            setMessage({ text: `Server Error. Please check F12 Console. Details: ${errorText.substring(0, 60)}...`, type: 'error' });
        }
      }
    } catch (error) {
      console.error(error);
      setMessage({ text: 'Network/Server connection error. Is the backend running?', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const quillModules = {
    toolbar: [['bold', 'italic', 'underline'], [{ 'list': 'ordered'}, { 'list': 'bullet' }], ['clean']]
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/lesson-plans/view/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function LessonPlanViewer() {
  const [lessons, setLessons] = useState([]);
  const [courses, setCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [activeModal, setActiveModal] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(null);
  const [saving, setSaving] = useState(false);

  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);

  const fetchAllData = async () => {
    try {
      const [lessonsRes, streamsRes] = await Promise.all([
        fetch('https://cfac.in/api/lesson-plans'),
        fetch('https://cfac.in/api/streams')
      ]);
      
      if (lessonsRes.ok) setLessons(await lessonsRes.json());
      if (streamsRes.ok) {
        const streamData = await streamsRes.json();
        const names = streamData.map(s => s.name || "Unnamed Course");
        setCourses(names);
        
        if (names.length > 0) setSelectedCourse(names[0]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  // --- DYNAMIC DATE CALCULATOR ---
  const getDatesForWeek = (weekNum) => {
    // Calculates the dates based on a January 1st academic session start
    const currentYear = new Date().getFullYear();
    const sessionStart = new Date(currentYear, 0, 1); // <--- Month 0 is January
    
    const weekStart = new Date(sessionStart);
    weekStart.setDate(sessionStart.getDate() + (weekNum - 1) * 7);
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const formatDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
  };
  // -------------------------------

  // Safely extract and clean image paths
  const modalImages = activeModal?.file_path ? activeModal.file_path.split(',').map(s => s.trim()).filter(s => s !== '') : [];

  const getEmbedUrl = (url) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  };

  const hasContent = (htmlString) => {
    if (!htmlString) return false;
    return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  };

  const handleEditClick = () => {
    let parsedSections = [];
    
    if (activeModal.dynamic_sections) {
        // Use new dynamic structure
        try { 
            parsedSections = typeof activeModal.dynamic_sections === 'string' 
                ? JSON.parse(activeModal.dynamic_sections) 
                : activeModal.dynamic_sections; 
        } catch(e){}
    } else {
        // Auto-migrate legacy lessons to the new dynamic structure for editing
        if (hasContent(activeModal.general_objectives)) parsedSections.push({ id: Date.now()+1, title: 'General Objectives', content: activeModal.general_objectives });
        if (hasContent(activeModal.teaching_method)) parsedSections.push({ id: Date.now()+2, title: 'Teaching Method', content: activeModal.teaching_method });
        if (hasContent(activeModal.previous_knowledge)) parsedSections.push({ id: Date.now()+3, title: 'Previous Knowledge', content: activeModal.previous_knowledge });
        if (hasContent(activeModal.material_required)) parsedSections.push({ id: Date.now()+4, title: 'Materials Required', content: activeModal.material_required });
        if (hasContent(activeModal.procedure)) parsedSections.push({ id: Date.now()+5, title: 'Classwork Procedure', content: activeModal.procedure });
        if (hasContent(activeModal.comprehensive_question)) parsedSections.push({ id: Date.now()+6, title: 'Comprehensive Question', content: activeModal.comprehensive_question });
        if (hasContent(activeModal.homework)) parsedSections.push({ id: Date.now()+7, title: 'Homework Assignment', content: activeModal.homework });
    }
    
    setEditData({ ...activeModal, dynamic_sections_array: parsedSections }); 
    setSelectedFiles([]); 
    setIsEditing(true);
  };

  // --- Dynamic Form Handlers ---
  const handleEditChange = (e) => setEditData({ ...editData, [e.target.name]: e.target.value });
  
  const addSection = () => {
      setEditData(prev => ({
          ...prev,
          dynamic_sections_array: [...(prev.dynamic_sections_array || []), { id: Date.now(), title: '', content: '' }]
      }));
  };

  const updateSectionTitle = (index, value) => {
      const newSections = [...editData.dynamic_sections_array];
      newSections[index].title = value; 
      setEditData({ ...editData, dynamic_sections_array: newSections });
  };

  const updateSectionContent = (index, value) => {
      const newSections = [...editData.dynamic_sections_array];
      newSections[index].content = value;
      setEditData({ ...editData, dynamic_sections_array: newSections });
  };

  const removeSection = (index) => {
      const newSections = editData.dynamic_sections_array.filter((_, i) => i !== index);
      setEditData({ ...editData, dynamic_sections_array: newSections });
  };
  // -----------------------------
  
  // INBUILT IMAGE COMPRESSOR
  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200; 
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
          }, 'image/jpeg', 0.7); 
        };
      };
    });
  };

  const handleMultipleFileChange = async (e) => {
    setIsCompressing(true);
    const files = Array.from(e.target.files);
    const compressedFiles = [];
    for (let file of files) {
      if (file.type.startsWith('image/')) {
        compressedFiles.push(await compressImage(file));
      } else {
        compressedFiles.push(file); 
      }
    }
    setSelectedFiles(compressedFiles);
    setIsCompressing(false);
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const submitData = new FormData();
    Object.keys(editData).forEach(key => {
      // Avoid sending the raw file path string or local array directly
      if(key !== 'file_path' && key !== 'dynamic_sections_array' && key !== 'dynamic_sections') {
        submitData.append(key, editData[key] || '');
      }
    });

    // Send the dynamic sections back as a JSON string
    if (editData.dynamic_sections_array) {
        submitData.append('dynamic_sections', JSON.stringify(editData.dynamic_sections_array));
    }

    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    submitData.append('admin_name', currentUser.name || currentUser.full_name || 'Admin');
    submitData.append('admin_email', currentUser.email || 'System');

    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const res = await fetch(`https://cfac.in/api/lesson-plans/${editData.id}`, {
        method: 'PUT',
        body: submitData
      });
      if (res.ok) {
        alert("Lesson updated successfully!");
        setIsEditing(false);
        setActiveModal(null); 
        fetchAllData(); 
      } else {
        alert("Failed to update.");
      }
    } catch (err) {
      alert("Server error.");
    } finally {
      setSaving(false);
    }
  };

  const quillModules = { toolbar: [['bold', 'italic', 'underline'], [{'list': 'ordered'}, {'list': 'bullet'}], ['clean']] };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/lesson-plans/view/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function LessonPlanViewer() {
  const [lessons, setLessons] = useState([]);
  const [courses, setCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null); // Added to prevent infinite loading screens
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [activeModal, setActiveModal] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(null);
  const [saving, setSaving] = useState(false);

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isCompressing, setIsCompressing] = useState(false);

  const fetchAllData = async () => {
    try {
      const [lessonsRes, streamsRes] = await Promise.all([
        fetch('https://cfac.in/api/lesson-plans'),
        fetch('https://cfac.in/api/streams')
      ]);
      
      if (lessonsRes.ok) {
        setLessons(await lessonsRes.json());
      } else {
        setFetchError("Failed to load lesson plans from server.");
      }

      if (streamsRes.ok) {
        const streamData = await streamsRes.json();
        const names = streamData.map(s => s.name || "Unnamed Course");
        
        // ✨ Eliminates duplicate keys (like two '7th Year' courses)
        const uniqueNames = [...new Set(names)];
        setCourses(uniqueNames);
        
        if (uniqueNames.length > 0) setSelectedCourse(uniqueNames[0]);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setFetchError("Network error: Could not connect to API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  // --- MEMOIZED DATA MAP (Eliminates O(N) Loop Lag / Browser Freezing) ---
  const lessonsMap = useMemo(() => {
    const map = new Map();
    lessons.forEach(l => {
      if (l.course_name === selectedCourse || selectedCourse === '') {
        if (!map.has(l.week_number)) {
          map.set(l.week_number, l);
        }
      }
    });
    return map;
  }, [lessons, selectedCourse]);

  // --- DYNAMIC DATE CALCULATOR ---
  const getDatesForWeek = useCallback((weekNum) => {
    const currentYear = new Date().getFullYear();
    const sessionStart = new Date(currentYear, 0, 1); 
    
    const weekStart = new Date(sessionStart);
    weekStart.setDate(sessionStart.getDate() + (weekNum - 1) * 7);
    
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    
    const formatDate = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
  }, []);

  const modalImages = useMemo(() => {
    return activeModal?.file_path ? activeModal.file_path.split(',').map(s => s.trim()).filter(s => s !== '') : [];
  }, [activeModal]);

  const getEmbedUrl = useCallback((url) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  }, []);

  const hasContent = useCallback((htmlString) => {
    if (!htmlString) return false;
    return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  }, []);

  const handleEditClick = () => {
    let parsedSections = [];
    
    if (activeModal.dynamic_sections) {
        try { 
            parsedSections = typeof activeModal.dynamic_sections === 'string' 
                ? JSON.parse(activeModal.dynamic_sections) 
                : activeModal.dynamic_sections; 
        } catch(e){}
    } else {
        if (hasContent(activeModal.general_objectives)) parsedSections.push({ id: Date.now()+1, title: 'General Objectives', content: activeModal.general_objectives });
        if (hasContent(activeModal.teaching_method)) parsedSections.push({ id: Date.now()+2, title: 'Teaching Method', content: activeModal.teaching_method });
        if (hasContent(activeModal.previous_knowledge)) parsedSections.push({ id: Date.now()+3, title: 'Previous Knowledge', content: activeModal.previous_knowledge });
        if (hasContent(activeModal.material_required)) parsedSections.push({ id: Date.now()+4, title: 'Materials Required', content: activeModal.material_required });
        if (hasContent(activeModal.procedure)) parsedSections.push({ id: Date.now()+5, title: 'Classwork Procedure', content: activeModal.procedure });
        if (hasContent(activeModal.comprehensive_question)) parsedSections.push({ id: Date.now()+6, title: 'Comprehensive Question', content: activeModal.comprehensive_question });
        if (hasContent(activeModal.homework)) parsedSections.push({ id: Date.now()+7, title: 'Homework Assignment', content: activeModal.homework });
    }
    
    setEditData({ ...activeModal, dynamic_sections_array: parsedSections }); 
    setSelectedFiles([]); 
    setIsEditing(true);
  };

  const handleEditChange = useCallback((e) => setEditData(prev => ({ ...prev, [e.target.name]: e.target.value })), []);
  
  const addSection = useCallback(() => {
      setEditData(prev => ({
          ...prev,
          dynamic_sections_array: [...(prev.dynamic_sections_array || []), { id: Date.now(), title: '', content: '' }]
      }));
  }, []);

  const updateSectionTitle = useCallback((index, value) => {
      setEditData(prev => {
        const newSections = [...prev.dynamic_sections_array];
        newSections[index].title = value; 
        return { ...prev, dynamic_sections_array: newSections };
      });
  }, []);

  const updateSectionContent = useCallback((index, value) => {
      setEditData(prev => {
        const newSections = [...prev.dynamic_sections_array];
        newSections[index].content = value;
        return { ...prev, dynamic_sections_array: newSections };
      });
  }, []);

  const removeSection = useCallback((index) => {
      setEditData(prev => {
        const newSections = prev.dynamic_sections_array.filter((_, i) => i !== index);
        return { ...prev, dynamic_sections_array: newSections };
      });
  }, []);
  
  const compressImage = (file) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new window.Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200; 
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
          }, 'image/jpeg', 0.7); 
        };
      };
    });
  };

  const handleMultipleFileChange = async (e) => {
    setIsCompressing(true);
    const files = Array.from(e.target.files);
    const compressedFiles = [];
    for (let file of files) {
      if (file.type.startsWith('image/')) {
        compressedFiles.push(await compressImage(file));
      } else {
        compressedFiles.push(file); 
      }
    }
    setSelectedFiles(compressedFiles);
    setIsCompressing(false);
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const submitData = new FormData();
    Object.keys(editData).forEach(key => {
      if(key !== 'file_path' && key !== 'dynamic_sections_array' && key !== 'dynamic_sections') {
        submitData.append(key, editData[key] || '');
      }
    });

    if (editData.dynamic_sections_array) {
        submitData.append('dynamic_sections', JSON.stringify(editData.dynamic_sections_array));
    }

    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    submitData.append('admin_name', currentUser.name || currentUser.full_name || 'Admin');
    submitData.append('admin_email', currentUser.email || 'System');

    selectedFiles.forEach((file) => {
        submitData.append('lesson_file', file); 
    });

    try {
      const res = await fetch(`https://cfac.in/api/lesson-plans/${editData.id}`, {
        method: 'PUT',
        body: submitData
      });
      if (res.ok) {
        alert("Lesson updated successfully!");
        setIsEditing(false);
        setActiveModal(null); 
        fetchAllData(); 
      } else {
        alert("Failed to update.");
      }
    } catch (err) {
      alert("Server error.");
    } finally {
      setSaving(false);
    }
  };

  const quillModules = useMemo(() => ({ toolbar: [['bold', 'italic', 'underline'], [{'list': 'ordered'}, {'list': 'bullet'}], ['clean']] }), []);

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/lesson-plans/view/viewpage.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import 'react-quill-new/dist/quill.snow.css';

const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });

export default function LessonPlanViewer() {
  const [lessons, setLessons] = useState([]);
  const [courses, setCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [activeModal, setActiveModal] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState(null);
  const [editFile, setEditFile] = useState(null);
  const [saving, setSaving] = useState(false);

  const getCurrentWeek = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    return Math.floor((now - start) / (1000 * 60 * 60 * 24 * 7)) + 1;
  };
  const currentWeek = getCurrentWeek();

  const fetchAllData = async () => {
    try {
      const [lessonsRes, streamsRes] = await Promise.all([
        fetch('https://cfac.in/api/lesson-plans'),
        fetch('https://cfac.in/api/streams')
      ]);
      
      if (lessonsRes.ok) setLessons(await lessonsRes.json());
      if (streamsRes.ok) {
        const streamData = await streamsRes.json();
        // FIX: Ensuring we always have at least one valid string
        const names = streamData.map(s => s.name || "Unnamed Course");
        setCourses(names);
        
        // FIX: Only set a selected course if there actually is one
        if (names.length > 0) {
            setSelectedCourse(names[0]);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAllData(); }, []);

  const getEmbedUrl = (url) => {
    if (!url) return null;
    if (url.includes('youtube.com/watch?v=')) return url.replace('watch?v=', 'embed/');
    if (url.includes('youtu.be/')) return url.replace('youtu.be/', 'youtube.com/embed/');
    return url;
  };

  const hasContent = (htmlString) => {
    if (!htmlString) return false;
    return htmlString.replace(/<[^>]*>?/gm, '').trim().length > 0;
  };

  const handleEditClick = () => {
    setEditData({ ...activeModal }); 
    setIsEditing(true);
  };

  const handleEditChange = (e) => setEditData({ ...editData, [e.target.name]: e.target.value });
  const handleEditQuillChange = (val, fieldName) => setEditData({ ...editData, [fieldName]: val });
  
  const submitEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    
    const submitData = new FormData();
    Object.keys(editData).forEach(key => {
      if(key !== 'file_path') submitData.append(key, editData[key]);
    });
    if (editFile) submitData.append('lesson_file', editFile);

    try {
      const res = await fetch(`https://cfac.in/api/lesson-plans/${editData.id}`, {
        method: 'PUT',
        body: submitData
      });
      if (res.ok) {
        alert("Lesson updated successfully!");
        setIsEditing(false);
        setActiveModal(null); 
        fetchAllData(); 
      } else {
        alert("Failed to update.");
      }
    } catch (err) {
      alert("Server error.");
    } finally {
      setSaving(false);
    }
  };

  const quillModules = { toolbar: [['bold', 'italic', 'underline'], [{'list': 'ordered'}, {'list': 'bullet'}], ['clean']] };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/notice-board/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function AdminNoticeBoard() {
  const [notices, setNotices] = useState([]);
  const [schools, setSchools] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);

  const [formData, setFormData] = useState({ 
      title: '', content: '', priority: 'Normal', audience: 'All', publisher: 'CFAC' 
  });

  useEffect(() => { fetchNotices(); fetchSchools(); }, []);

  const fetchNotices = async () => {
      setLoading(true);
      try {
          const res = await fetch('https://cfac.in/api/notices');
          if (res.ok) setNotices(await res.json());
      } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const fetchSchools = async () => {
      try {
          const res = await fetch('https://cfac.in/api/schools');
          if (res.ok) setSchools(await res.json());
      } catch (err) { console.error(err); }
  };

  const toggleSchool = (code) => {
      if (code === 'ALL') { setSelectedSchools(['ALL']); } else {
          let current = selectedSchools.filter(s => s !== 'ALL');
          if (current.includes(code)) current = current.filter(c => c !== code);
          else current.push(code);
          setSelectedSchools(current.length === 0 ? ['ALL'] : current);
      }
  };

  const openNewForm = () => {
      setFormData({ title: '', content: '', priority: 'Normal', audience: 'All', publisher: 'CFAC' });
      setSelectedSchools(['ALL']);
      setShowForm(true);
      setIsDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      try {
          const payload = { ...formData, target_schools: JSON.stringify(selectedSchools) };
          const res = await fetch('https://cfac.in/api/notices', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) { fetchNotices(); setShowForm(false); } 
          else alert("Failed to publish notice. Check server logs.");
      } catch (err) { alert("Network error. Could not publish notice."); }
  };

  const deleteNotice = async (id) => {
      if(!confirm("Delete this notice?")) return;
      await fetch(`https://cfac.in/api/notices/${id}`, { method: 'DELETE' });
      fetchNotices();
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next'; // 1. IMPORTED TRANSLATION HOOK

export default function DashboardHome() {
  const { t, i18n } = useTranslation(); // 2. INITIALIZED ENGINE

  const [stats, setStats] = useState({ 
    schoolsCount: 0, 
    studentsCount: 0, 
    olympiadCount: 0 
  });
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(new Date());

  // =======================================================================
  // LIVE SYNC ENGINE: Fetches actual data from your existing APIs
  // =======================================================================
  const fetchStats = useCallback(async (isManual = false) => {
    if (isManual) setIsSyncing(true);
    try {
      // Fetching from the actual endpoints present in your app.js
      const [schoolsRes, studentsRes] = await Promise.all([
        fetch('https://cfac.in/api/schools'),
        fetch('https://cfac.in/api/students')
      ]);

      let sCount = 0;
      let stuCount = 0;

      if (schoolsRes.ok) {
        const schoolsData = await schoolsRes.json();
        sCount = schoolsData.length;
      }
      
      if (studentsRes.ok) {
        const studentsData = await studentsRes.json();
        // Filters only Active students for accurate live metrics
        stuCount = studentsData.filter(s => s.enrollment_status === 'Active').length;
      }

      setStats({
        schoolsCount: sCount,
        studentsCount: stuCount,
        olympiadCount: 0 // Placeholder until an Olympiad table is added to DB
      });
      
      setLastSyncTime(new Date());
    } catch (error) {
      console.error("Failed to fetch dashboard stats", error);
    } finally {
      setLoading(false);
      if (isManual) {
        setTimeout(() => setIsSyncing(false), 600); // Smooth UI feedback
      }
    }
  }, []);

  useEffect(() => {
    fetchStats();
    // Auto-polls every 30 seconds to keep the dashboard live
    const interval = setInterval(() => fetchStats(false), 30000);
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/results/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ResultsAndGrading() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC (UPDATED) ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  
  // Now dynamically includes NEXT year (currentYear + 1) down to 4 years ago!
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  const isCurrentSession = parseInt(session) >= currentYear;
  // ------------------------------------------

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  const [marksData, setMarksData] = useState({}); 
  const [marksStatusData, setMarksStatusData] = useState({}); 

  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  const [mounted, setMounted] = useState(false);

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A pan-India registered National level society),\nRegistered under the societies registration act XXI of 1860 (Govt. of India).Registration No-S/RS/DW(SW)/1618/2019.\nReg. Office- RZI-9/211, West Sagarpur, New Delhi-110046. Registered under the- e-ANUDAAN, Ministry of Social\nJustice & Empowerment, CSR,Ministry of Corporate Affairs and NITI Aayog- Govt. of India.\n\"Syllabus for child art & craft\"- recognized by The Global Open University, approved by the academic team of SOAD, K.R Mangalam University & registered under the\nGovt. of India (Copyright Act). Website-www.cfac.in. Email-contact@cfac.in.",
      courseStage: "", 
      examCenter: "", 
      issueDate: new Date().toISOString().split('T')[0],
      isRegeneration: false
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => { try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {} };
  const fetchStreams = async () => { try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {} };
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
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true); setHasLoaded(false); 
      try {
          // FAST FETCH: Asks the DB for the exact examinees needed, skipping the heavy frontend filter
          const stuRes = await fetch(`https://cfac.in/api/students/roster?school_code=${encodeURIComponent(selectedSchool)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}`);
          if (stuRes.ok) {
              setStudents(await stuRes.json());
          }

          // Fetch Subjects
          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          // Fetch Marks Status Data (Untouched - works exactly as before)
          const marksRes = await fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              const statusMap = {};
              
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) { marksMap[m.student_id] = {}; statusMap[m.student_id] = {}; }
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
                  statusMap[m.student_id][m.subject_id] = m.status || 'Approved';
              });
              setMarksData(marksMap);
              setMarksStatusData(statusMap);
          }
      } catch (err) { 
          console.error("Failed to load roster", err); 
      } finally { 
          setLoading(false); setHasLoaded(true); 
      }
  };

  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const calculateStudentResult = (studentId) => {
      let total_max = 0; let total_obtained = 0; let hasFailed = false;
      const subResults = [];

      subjects.forEach(sub => {
          const max = parseFloat(sub.max_marks);
          const min = parseFloat(sub.min_marks);
          const obtained = parseFloat(marksData[studentId]?.[sub.id] || 0);
          
          total_max += max; total_obtained += obtained;
          if (obtained < min) hasFailed = true;

          const subPercent = max > 0 ? (obtained / max) * 100 : 0;
          const grade = getRuleName(subPercent, gradingRules.grades, '');
          subResults.push({ ...sub, obtained, grade, id: sub.id });
      });

      const percentage = total_max > 0 ? ((total_obtained / total_max) * 100).toFixed(2) : 0;
      const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');
      
      return { total_max, total_obtained, percentage, division, hasFailed, subResults };
  };

  // --- SMART EXEMPTION LOGIC (UPDATED FOR PROMOTIONS) ---
  const isStudentLocked = (studentId) => {
      const student = students.find(s => s.id === studentId);
      
      // 1. CHECK PROMOTION STATUS
      // If the student's current profile class is STILL the same as the course we are viewing,
      // it means they have NOT been promoted yet. We leave them UNLOCKED so you can fix their marks!
      if (student && student.class_grade === selectedCourse) {
          return false; 
      }

      // 2. CHECK PENDING APPROVALS
      // If they were promoted but a school admin uploaded an edit, unlock it for verification.
      const isPending = subjects.some(sub => marksStatusData[studentId]?.[sub.id] === 'Pending');
      if (isPending) return false; 

      // 3. VAULT LOCK
      // If they have been promoted and have no pending issues, lock their historical record.
      return true; 
  };

  const handleMarkChange = (studentId, subjectId, value, maxMarks) => {
      if (isStudentLocked(studentId)) return; 

      let numVal = parseFloat(value);
      if (numVal > parseFloat(maxMarks)) {
          alert(`Marks cannot exceed the maximum of ${maxMarks} for this subject.`);
          return;
      }
      setMarksData(prev => ({ ...prev, [studentId]: { ...prev[studentId], [subjectId]: value } }));
  };

  const saveStudentMarks = async (student) => {
      if (isStudentLocked(student.id)) return;

      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      
      const payload = {
          student_id: student.id, registration_no: student.registration_no, exam_session: session, status: 'Approved',
          marks_data: subjects.map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] || 0 }))
      };

      try {
          const res = await fetch('https://cfac.in/api/exam-marks/save', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) {
              setSuccessId(student.id);
              setMarksStatusData(prev => {
                  const updatedStatuses = { ...prev[student.id] };
                  subjects.forEach(sub => { updatedStatuses[sub.id] = 'Approved'; });
                  return { ...prev, [student.id]: updatedStatuses };
              });
              setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to save marks."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped!");

      // --- NEW: STRICT MARKS VALIDATION ---
      const eligibleStudents = [];
      const skippedStudents = [];

      studentList.forEach(student => {
          // Check if THIS student has any subject with 0 or missing marks
          const hasZeroOrMissing = subjects.some(sub => {
              const mark = marksData[student.id]?.[sub.id];
              // Catches undefined, empty strings (""), or explicitly "0"
              return !mark || parseFloat(mark) === 0; 
          });

          if (hasZeroOrMissing) {
              skippedStudents.push(`• ${student.name} (${student.registration_no})`);
          } else {
              eligibleStudents.push(student);
          }
      });

      // Scenario 1: Single Print failed, or Bulk Print had ZERO eligible students
      if (eligibleStudents.length === 0) {
          return alert(`Print Blocked: No eligible students found.\nAll selected students have missing or 0 marks.\n\nSkipped:\n${skippedStudents.join('\n')}`);
      }

      // Scenario 2: Bulk Print had a mix. Warn the admin about who was skipped, but continue!
      if (skippedStudents.length > 0) {
          alert(`Notice: ${skippedStudents.length} student(s) were skipped because they have missing or 0 marks.\n\nSkipped Students:\n${skippedStudents.join('\n')}`);
      }

      // Proceed ONLY with the fully eligible students
      setPrintTarget(eligibleStudents);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      const securityHash = Math.random().toString(36).substring(2, 6).toUpperCase();
      const studentsWithSerials = printTarget.map(st => {
          const baseNumber = 100100 + parseInt(st.id); 
          const serialNum = printSettings.isRegeneration ? `${session}/${baseNumber}-${securityHash}` : `${session}/${baseNumber}`;
          return { ...st, serial_number: serialNum };
      });
      setStudentsToPrint(studentsWithSerials);
      setTimeout(() => { window.print(); setTimeout(() => setStudentsToPrint([]), 500); }, 1500); 
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // =========================================================================
  // THE PERFECTED MARKHSEET TEMPLATE (Govt. Board Standard - Smart Scaling)
  // =========================================================================
  const pdfMarkhseets = (
      <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student, idx) => {
              const res = calculateStudentResult(student.id);
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              
              const watermarkCSS = `url("data:image/svg+xml,%3Csvg width='130' height='35' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='10' y='25' font-family='Arial' font-size='15' font-weight='bold' fill='%23000000' fill-opacity='0.15'%3E CFAC CFAC %3C/text%3E%3C/svg%3E")`;
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              const displayExamCenter = printSettings.examCenter.trim() !== "" ? printSettings.examCenter : `${activeSchoolData?.city || ''}, ${activeSchoolData?.state || ''}`;

              const subCount = res.subResults.length;
              const isFew = subCount <= 4;
              const isMedium = subCount > 4 && subCount <= 6;
              
              const tablePadding = isFew ? 'py-1.5' : isMedium ? 'py-1' : 'py-0.5';
              const tableTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const tableHeaderSize = isFew ? 'text-[15px]' : isMedium ? 'text-[14px]' : 'text-[12px]';
              const detailTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const detailSpace = isFew ? 'gap-2.5' : isMedium ? 'gap-1.5' : 'gap-1';
              const photoSize = isFew ? 'w-[32mm] h-[40mm]' : isMedium ? 'w-[28mm] h-[35mm]' : 'w-[26mm] h-[33mm]';
              const titleSize = isFew ? 'text-[21px]' : isMedium ? 'text-[18px]' : 'text-[16px]';
              const sessionSize = isFew ? 'text-[17px]' : isMedium ? 'text-[15px]' : 'text-[14px]';
              const sectionGap = isFew ? 'mt-4' : isMedium ? 'mt-2' : 'mt-1';
              const boxPadding = isFew ? 'py-4 px-7' : isMedium ? 'py-2 px-7' : 'py-1.5 px-7';

              return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/results/page-backup.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ResultsAndGrading() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  // Filter States
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  
  // Data States
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [marksData, setMarksData] = useState({}); 
  
  // UI & Print States
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  const [mounted, setMounted] = useState(false);

  // Print Configuration States
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A pan-India registered National level society),\nRegistered under the societies registration act XXI of 1860 (Govt. of India).Registration No-S/RS/DW(SW)/1618/2019.\nReg. Office- RZI-9/211, West Sagarpur, New Delhi-110046. Registered under the- e-ANUDAAN, Ministry of Social\nJustice & Empowerment, CSR,Ministry of Corporate Affairs and NITI Aayog- Govt. of India.\n\"Syllabus for child art & craft\"- recognized by The Global Open University & registered under the\nGovt. of India (Copyright Act). Website-www.cfac.in. Email-contact@cfac.in.",
      courseStage: "", 
      examCenter: "", 
      issueDate: new Date().toISOString().split('T')[0],
      isRegeneration: false
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => {
      setHasLoaded(false);
  }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const fetchRules = async () => {
      try { 
          const res = await fetch('https://cfac.in/api/grading-rules'); 
          if (res.ok) {
              const rules = await res.json();
              setGradingRules({
                  grades: rules.filter(r => r.rule_type === 'Grade'),
                  divisions: rules.filter(r => r.rule_type === 'Division')
              });
          }
      } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true);
      setHasLoaded(false); 
      try {
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === selectedSchool && 
                  s.stream === selectedStream && 
                  s.class_grade === selectedCourse
              );
              setStudents(filtered);
          }

          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          const marksRes = await fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) marksMap[m.student_id] = {};
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
              });
              setMarksData(marksMap);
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
      
      const payload = {
          student_id: student.id, registration_no: student.registration_no, exam_session: session,
          marks_data: subjects.map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] || 0 }))
      };

      try {
          const res = await fetch('https://cfac.in/api/exam-marks/save', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) {
              setSuccessId(student.id); setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to save marks."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped!");
      setPrintTarget(studentList);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      
      const securityHash = Math.random().toString(36).substring(2, 6).toUpperCase();
      
      // CRITICAL FIX: Base number is now locked to the student's permanent Database ID (st.id)
      const studentsWithSerials = printTarget.map(st => {
          // If st.id is 1, this becomes 100101. If st.id is 24, it becomes 100124.
          const baseNumber = 100100 + parseInt(st.id); 
          
          const serialNum = printSettings.isRegeneration 
              ? `${session}/${baseNumber}-${securityHash}` 
              : `${session}/${baseNumber}`;
              
          return { ...st, serial_number: serialNum };
      });

      setStudentsToPrint(studentsWithSerials);
      
      setTimeout(() => {
          window.print();
          setTimeout(() => setStudentsToPrint([]), 500); 
      }, 1500); 
  };

  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const calculateStudentResult = (studentId) => {
      let total_max = 0; let total_obtained = 0; let hasFailed = false;
      const subResults = [];

      subjects.forEach(sub => {
          const max = parseFloat(sub.max_marks);
          const min = parseFloat(sub.min_marks);
          const obtained = parseFloat(marksData[studentId]?.[sub.id] || 0);
          
          total_max += max; total_obtained += obtained;
          if (obtained < min) hasFailed = true;

          const subPercent = max > 0 ? (obtained / max) * 100 : 0;
          const grade = getRuleName(subPercent, gradingRules.grades, '');
          subResults.push({ ...sub, obtained, grade });
      });

      const percentage = total_max > 0 ? ((total_obtained / total_max) * 100).toFixed(2) : 0;
      const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');
      
      return { total_max, total_obtained, percentage, division, hasFailed, subResults };
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

// =========================================================================
  // THE PERFECTED MARKHSEET TEMPLATE (Govt. Board Standard - Smart Scaling)
  // =========================================================================
  const pdfMarkhseets = (
      <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student, idx) => {
              const res = calculateStudentResult(student.id);
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              
              // GOVERNMENT STANDARD WATERMARK: Higher density (smaller width/height) & higher opacity (0.15)
              const watermarkCSS = `url("data:image/svg+xml,%3Csvg width='130' height='35' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='10' y='25' font-family='Arial' font-size='15' font-weight='bold' fill='%23000000' fill-opacity='0.15'%3E CFAC CFAC %3C/text%3E%3C/svg%3E")`;
              
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              const displayExamCenter = printSettings.examCenter.trim() !== "" ? printSettings.examCenter : `${activeSchoolData?.city || ''}, ${activeSchoolData?.state || ''}`;

              // --- ADVANCED SMART SCALING LOGIC ---
              const subCount = res.subResults.length;
              const isFew = subCount <= 4;
              const isMedium = subCount > 4 && subCount <= 6;
              
              // TABLE PADDING REDUCED: Since 'h-full' automatically stretches rows to fill empty space, 
              // keeping padding small prevents the table from growing beyond the white box and clipping the bottom.
              const tablePadding = isFew ? 'py-1.5' : isMedium ? 'py-1' : 'py-0.5';
              const tableTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const tableHeaderSize = isFew ? 'text-[15px]' : isMedium ? 'text-[14px]' : 'text-[12px]';
              const detailTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const detailSpace = isFew ? 'gap-2.5' : isMedium ? 'gap-1.5' : 'gap-1';
              const photoSize = isFew ? 'w-[32mm] h-[40mm]' : isMedium ? 'w-[28mm] h-[35mm]' : 'w-[26mm] h-[33mm]';
              const titleSize = isFew ? 'text-[21px]' : isMedium ? 'text-[18px]' : 'text-[16px]';
              const sessionSize = isFew ? 'text-[17px]' : isMedium ? 'text-[15px]' : 'text-[14px]';
              const sectionGap = isFew ? 'mt-4' : isMedium ? 'mt-2' : 'mt-1';
              const boxPadding = isFew ? 'py-4 px-7' : isMedium ? 'py-2 px-7' : 'py-1.5 px-7';

              return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/results/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ResultsAndGrading() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC (UPDATED) ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  
  // Now dynamically includes NEXT year (currentYear + 1) down to 4 years ago!
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  const isCurrentSession = parseInt(session) >= currentYear;
  // ------------------------------------------

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  const [marksData, setMarksData] = useState({}); 
  const [marksStatusData, setMarksStatusData] = useState({}); 

  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  const [mounted, setMounted] = useState(false);

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A pan-India registered National level society),\nRegistered under the societies registration act XXI of 1860 (Govt. of India).Registration No-S/RS/DW(SW)/1618/2019.\nReg. Office- RZI-9/211, West Sagarpur, New Delhi-110046. Registered under the- e-ANUDAAN, Ministry of Social\nJustice & Empowerment, CSR,Ministry of Corporate Affairs and NITI Aayog- Govt. of India.\n\"Syllabus for child art & craft\"- recognized by The Global Open University, approved by the academic team of SOAD, K.R Mangalam University & registered under the\nGovt. of India (Copyright Act). Website-www.cfac.in. Email-contact@cfac.in.",
      courseStage: "", 
      examCenter: "", 
      issueDate: new Date().toISOString().split('T')[0],
      isRegeneration: false
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => { try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {} };
  const fetchStreams = async () => { try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {} };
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
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true); setHasLoaded(false); 
      setSelectedStudentIds([]); // Clear selection when fetching a new roster
      try {
          // FAST FETCH: Asks the DB for the exact examinees needed, skipping the heavy frontend filter
          const stuRes = await fetch(`https://cfac.in/api/students/roster?school_code=${encodeURIComponent(selectedSchool)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}`);
          if (stuRes.ok) {
              setStudents(await stuRes.json());
          }

          // Fetch Subjects
          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          // Fetch Marks Status Data (Untouched - works exactly as before)
          const marksRes = await fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              const statusMap = {};
              
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) { marksMap[m.student_id] = {}; statusMap[m.student_id] = {}; }
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
                  statusMap[m.student_id][m.subject_id] = m.status || 'Approved';
              });
              setMarksData(marksMap);
              setMarksStatusData(statusMap);
          }
      } catch (err) { 
          console.error("Failed to load roster", err); 
      } finally { 
          setLoading(false); setHasLoaded(true); 
      }
  };

  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const calculateStudentResult = (studentId) => {
      let total_max = 0; let total_obtained = 0; let hasFailed = false;
      const subResults = [];

      subjects.forEach(sub => {
          const max = parseFloat(sub.max_marks);
          const min = parseFloat(sub.min_marks);
          const obtained = parseFloat(marksData[studentId]?.[sub.id] || 0);
          
          total_max += max; total_obtained += obtained;
          if (obtained < min) hasFailed = true;

          const subPercent = max > 0 ? (obtained / max) * 100 : 0;
          const grade = getRuleName(subPercent, gradingRules.grades, '');
          subResults.push({ ...sub, obtained, grade, id: sub.id });
      });

      const percentage = total_max > 0 ? ((total_obtained / total_max) * 100).toFixed(2) : 0;
      const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');
      
      return { total_max, total_obtained, percentage, division, hasFailed, subResults };
  };

  // --- SMART EXEMPTION LOGIC (UPDATED FOR PROMOTIONS) ---
  const isStudentLocked = (studentId) => {
      const student = students.find(s => s.id === studentId);
      
      // 1. CHECK PROMOTION STATUS
      // If the student's current profile class is STILL the same as the course we are viewing,
      // it means they have NOT been promoted yet. We leave them UNLOCKED so you can fix their marks!
      if (student && student.class_grade === selectedCourse) {
          return false; 
      }

      // 2. CHECK PENDING APPROVALS
      // If they were promoted but a school admin uploaded an edit, unlock it for verification.
      const isPending = subjects.some(sub => marksStatusData[studentId]?.[sub.id] === 'Pending');
      if (isPending) return false; 

      // 3. VAULT LOCK
      // If they have been promoted and have no pending issues, lock their historical record.
      return true; 
  };

  const handleMarkChange = (studentId, subjectId, value, maxMarks) => {
      if (isStudentLocked(studentId)) return; 

      let numVal = parseFloat(value);
      if (numVal > parseFloat(maxMarks)) {
          alert(`Marks cannot exceed the maximum of ${maxMarks} for this subject.`);
          return;
      }
      setMarksData(prev => ({ ...prev, [studentId]: { ...prev[studentId], [subjectId]: value } }));
  };

  const saveStudentMarks = async (student) => {
      if (isStudentLocked(student.id)) return;

      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      
      // ONLY send subjects that have actual marks entered (ignores empty boxes)
      const validMarksData = subjects
          .filter(sub => studentMarks[sub.id] !== undefined && studentMarks[sub.id] !== '')
          .map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] }));

      if (validMarksData.length === 0) {
          alert("Please enter at least one mark before saving.");
          setSavingId(null);
          return;
      }

      const payload = {
          student_id: student.id, registration_no: student.registration_no, exam_session: session, status: 'Approved',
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
                  validMarksData.forEach(m => { updatedStatuses[m.subject_id] = 'Approved'; });
                  return { ...prev, [student.id]: updatedStatuses };
              });
              setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to save marks."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped!");

      // --- NEW: STRICT MARKS VALIDATION ---
      const eligibleStudents = [];
      const skippedStudents = [];

      studentList.forEach(student => {
          // Check if THIS student has any subject with 0 or missing marks
          const hasZeroOrMissing = subjects.some(sub => {
              const mark = marksData[student.id]?.[sub.id];
              // Catches undefined, empty strings (""), or explicitly "0"
              return !mark || parseFloat(mark) === 0; 
          });

          if (hasZeroOrMissing) {
              skippedStudents.push(`• ${student.name} (${student.registration_no})`);
          } else {
              eligibleStudents.push(student);
          }
      });

      // Scenario 1: Single Print failed, or Bulk Print had ZERO eligible students
      if (eligibleStudents.length === 0) {
          return alert(`Print Blocked: No eligible students found.\nAll selected students have missing or 0 marks.\n\nSkipped:\n${skippedStudents.join('\n')}`);
      }

      // Scenario 2: Bulk Print had a mix. Warn the admin about who was skipped, but continue!
      if (skippedStudents.length > 0) {
          alert(`Notice: ${skippedStudents.length} student(s) were skipped because they have missing or 0 marks.\n\nSkipped Students:\n${skippedStudents.join('\n')}`);
      }

      // Proceed ONLY with the fully eligible students
      setPrintTarget(eligibleStudents);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      const securityHash = Math.random().toString(36).substring(2, 6).toUpperCase();
      const studentsWithSerials = printTarget.map(st => {
          const baseNumber = 100100 + parseInt(st.id); 
          const serialNum = printSettings.isRegeneration ? `${session}/${baseNumber}-${securityHash}` : `${session}/${baseNumber}`;
          return { ...st, serial_number: serialNum };
      });
      setStudentsToPrint(studentsWithSerials);
      setTimeout(() => { window.print(); setTimeout(() => setStudentsToPrint([]), 500); }, 1500); 
  };

  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // Extract only the streams assigned to the selected school
  let uniqueStreams = [];
  if (activeSchoolData && activeSchoolData.streams_offered) {
      try {
          uniqueStreams = typeof activeSchoolData.streams_offered === 'string' 
              ? JSON.parse(activeSchoolData.streams_offered) 
              : activeSchoolData.streams_offered;
      } catch(e) {}
  } 
  
  if (uniqueStreams.length === 0) {
      uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  }

  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  // --- SELECTION HANDLERS ---
  const handleSelectAll = (e) => {
      if (e.target.checked) {
          setSelectedStudentIds(students.map(s => s.id));
      } else {
          setSelectedStudentIds([]);
      }
  };

  const handleSelectStudent = (id) => {
      if (selectedStudentIds.includes(id)) {
          setSelectedStudentIds(selectedStudentIds.filter(sId => sId !== id));
      } else {
          setSelectedStudentIds([...selectedStudentIds, id]);
      }
  };

  // =========================================================================
  // THE PERFECTED MARKHSEET TEMPLATE (Govt. Board Standard - Smart Scaling)
  // =========================================================================
  const pdfMarkhseets = (
      <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student, idx) => {
              const res = calculateStudentResult(student.id);
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              
              const watermarkCSS = `url("data:image/svg+xml,%3Csvg width='130' height='35' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='10' y='25' font-family='Arial' font-size='15' font-weight='bold' fill='%23000000' fill-opacity='0.15'%3E CFAC CFAC %3C/text%3E%3C/svg%3E")`;
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              const displayExamCenter = printSettings.examCenter.trim() !== "" ? printSettings.examCenter : `${activeSchoolData?.city || ''}, ${activeSchoolData?.state || ''}`;

              const subCount = res.subResults.length;
              const isFew = subCount <= 4;
              const isMedium = subCount > 4 && subCount <= 6;
              
              const tablePadding = isFew ? 'py-1.5' : isMedium ? 'py-1' : 'py-0.5';
              const tableTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const tableHeaderSize = isFew ? 'text-[15px]' : isMedium ? 'text-[14px]' : 'text-[12px]';
              const detailTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const detailSpace = isFew ? 'gap-2.5' : isMedium ? 'gap-1.5' : 'gap-1';
              const photoSize = isFew ? 'w-[32mm] h-[40mm]' : isMedium ? 'w-[28mm] h-[35mm]' : 'w-[26mm] h-[33mm]';
              const titleSize = isFew ? 'text-[21px]' : isMedium ? 'text-[18px]' : 'text-[16px]';
              const sessionSize = isFew ? 'text-[17px]' : isMedium ? 'text-[15px]' : 'text-[14px]';
              const sectionGap = isFew ? 'mt-4' : isMedium ? 'mt-2' : 'mt-1';
              const boxPadding = isFew ? 'py-4 px-7' : isMedium ? 'py-2 px-7' : 'py-1.5 px-7';

              return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/school-features/Admin School-Feature page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolFeatures() {
  const [schools, setSchools] = useState([]);
  const [activeSchool, setActiveSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  // Advanced Deep-Nested Feature Configuration Schema
  const defaultFeatures = { 
      // MODIFIED: Added student_timeline: true
      student_registry: { enabled: true, download_report: true, edit_profile: true, mark_fees_cash: true, suspend_students: true, student_timeline: true, update_photo: true },
      enroll_students: { enabled: true },
      syllabus: { enabled: true },
      fee_master: { enabled: true },
      fee_approvals: { enabled: true, show_reports: true },
      student_portal_fees: { enabled: true, allow_online_payments: false },
	  hall_of_fame: { enabled: true },
      notice_board: { enabled: true },
      download_hub: { enabled: true },
      news_events: { enabled: true },
      results: { enabled: true, download_rank_report: true },
      id_cards: { enabled: true },
      admit_cards: { enabled: true },
      certificates: { enabled: true },
	  payment_gateway: { enabled: true }
  };

  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchSchools();
  }, []);

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://cfac.in/api/schools');
      const data = await res.json();
      setSchools(data);
    } catch (err) {
      setMessage("Failed to load schools.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSchool = (school) => {
    let parsedFeatures = JSON.parse(JSON.stringify(defaultFeatures)); // Deep copy defaults
    try { 
        if (school.features_config) {
            const dbFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config;
            Object.keys(dbFeatures).forEach(key => {
                if (parsedFeatures[key]) {
                    parsedFeatures[key] = { ...parsedFeatures[key], ...dbFeatures[key] };
                }
            });
        }
    } catch(e){}

    setFormData({
        ...school,
        password: school.password || '', 
        features_config: parsedFeatures
    });
    setActiveSchool(school);
    setMessage('');
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMainToggle = (moduleKey) => {
      setFormData({
          ...formData,
          features_config: { 
              ...formData.features_config, 
              [moduleKey]: { ...formData.features_config[moduleKey], enabled: !formData.features_config[moduleKey].enabled } 
          }
      });
  };

  const handleSubToggle = (moduleKey, subKey) => {
      setFormData({
          ...formData,
          features_config: { 
              ...formData.features_config, 
              [moduleKey]: { ...formData.features_config[moduleKey], [subKey]: !formData.features_config[moduleKey][subKey] } 
          }
      });
  };

  const saveSchoolUpdates = async () => {
      setLoading(true);
      try {
          const res = await fetch(`https://cfac.in/api/schools/${formData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(formData)
          });
          if (res.ok) {
              setMessage("Settings saved successfully!");
              fetchSchools();
              setTimeout(() => setMessage(''), 3000);
          } else {
              const errData = await res.json().catch(() => ({}));
              setMessage(`Error: ${errData.error || 'Failed to save details.'}`);
          }
      } catch (err) {
          setMessage("Network Error.");
      } finally {
          setLoading(false);
      }
  };

  const copyLoginCredentials = () => {
      const loginUrl = `${window.location.origin}/school-portal/login`;
      const textToCopy = `Welcome to CFAC!\n\nAccess your School Admin Portal here:\n🔗 ${loginUrl}\n\nUsername (School Code): ${formData.code}\nPassword: ${formData.password || 'Not Set'}\n\nPlease keep these credentials secure.`;
      
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      try {
          document.execCommand('copy');
          setCopied(true);
          setTimeout(() => setCopied(false), 3000);
      } catch (err) {}
      document.body.removeChild(textArea);
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/school-features/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolFeatures() {
  const [schools, setSchools] = useState([]);
  const [activeSchool, setActiveSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  // Advanced Deep-Nested Feature Configuration Schema
  const defaultFeatures = { 
      // MODIFIED: Added mark_examee: true
      student_registry: { enabled: true, download_report: true, edit_profile: true, mark_fees_cash: true, suspend_students: true, student_timeline: true, update_photo: true, mark_examee: false },
      syllabus: { enabled: true },
      fee_master: { enabled: true },
      fee_approvals: { enabled: true, show_reports: true },
      student_portal_fees: { enabled: true, allow_online_payments: false },
	  hall_of_fame: { enabled: true },
      notice_board: { enabled: true },
      download_hub: { enabled: true },
      news_events: { enabled: true },
      results: { enabled: true, download_rank_report: true },
      id_cards: { enabled: true },
      admit_cards: { enabled: true },
      certificates: { enabled: true },
	  payment_gateway: { enabled: true },
	  academic_syllabus: { enabled: false },
	  national_art_olympiad: { 
        enabled: false, 
        school_portal: false, 
        student_portal: false 
    }
};

  const [formData, setFormData] = useState({});

  useEffect(() => {
    fetchSchools();
  }, []);

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://cfac.in/api/schools');
      const data = await res.json();
      setSchools(data);
    } catch (err) {
      setMessage("Failed to load schools.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSchool = (school) => {
    let parsedFeatures = JSON.parse(JSON.stringify(defaultFeatures)); // Deep copy defaults
    try { 
        if (school.features_config) {
            const dbFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config;
            Object.keys(dbFeatures).forEach(key => {
                if (parsedFeatures[key]) {
                    parsedFeatures[key] = { ...parsedFeatures[key], ...dbFeatures[key] };
                }
            });
        }
    } catch(e){}

    setFormData({
        ...school,
        password: school.password || '', 
        features_config: parsedFeatures
    });
    setActiveSchool(school);
    setMessage('');
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMainToggle = (moduleKey) => {
      // Safely grab the current module, or create a blank one if it's brand new to the database
      const currentModule = formData.features_config?.[moduleKey] || {};
      
      setFormData({
          ...formData,
          features_config: { 
              ...formData.features_config, 
              [moduleKey]: { 
                  ...currentModule, 
                  enabled: !currentModule.enabled 
              } 
          }
      });
  };

  const handleSubToggle = (moduleKey, subKey) => {
      setFormData({
          ...formData,
          features_config: { 
              ...formData.features_config, 
              [moduleKey]: { ...formData.features_config[moduleKey], [subKey]: !formData.features_config[moduleKey][subKey] } 
          }
      });
  };

  const saveSchoolUpdates = async () => {
      setLoading(true);
      try {
          // Create a copy of formData to manipulate before sending
          const payload = { ...formData };
          
          // If the password is empty, remove it so the database doesn't overwrite it
          if (!payload.password || payload.password.trim() === '') {
              delete payload.password;
          }

          const res = await fetch(`https://cfac.in/api/schools/${formData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload) // Send the modified payload instead of formData
          });
          
          if (res.ok) {
              setMessage("Settings saved successfully!");
              fetchSchools();
              setTimeout(() => setMessage(''), 3000);
          } else {
              const errData = await res.json().catch(() => ({}));
              setMessage(`Error: ${errData.error || 'Failed to save details.'}`);
          }
      } catch (err) {
          setMessage("Network Error.");
      } finally {
          setLoading(false);
      }
  };

  const copyLoginCredentials = () => {
      const loginUrl = `${window.location.origin}/school-portal/login`;
      const textToCopy = `Welcome to CFAC!\n\nAccess your School Admin Portal here:\n🔗 ${loginUrl}\n\nUsername (School Code): ${formData.code}\nPassword: ${formData.password || 'Not Set'}\n\nPlease keep these credentials secure.`;
      
      const textArea = document.createElement("textarea");
      textArea.value = textToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      try {
          document.execCommand('copy');
          setCopied(true);
          setTimeout(() => setCopied(false), 3000);
      } catch (err) {}
      document.body.removeChild(textArea);
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/schools/page - Copy (2).js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function ManageSchools() {
  const [schools, setSchools] = useState([]);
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
        courses_offered: [], payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
        logo_url: '', signature_url: '' 
    });
    setOriginalPaymentData(null); 
    setIsEditing(false);
    setShowForm(true);
  };

  const openEditForm = (school) => {
    let parsedCourses = [];
    let parsedFeatures = {};
    
    try { parsedCourses = typeof school.courses_offered === 'string' ? JSON.parse(school.courses_offered) : school.courses_offered; } catch(e){}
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

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/schools/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function ManageSchools() {
  const [schools, setSchools] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copiedId, setCopiedId] = useState(null); 
  
  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  
  // NEW: State to hold the original payment details for comparison
  const [originalPaymentData, setOriginalPaymentData] = useState(null);

  const [formData, setFormData] = useState({
    id: null, name: '', code: '', city: '', state: '', 
    principal_name: '', contact_email: '', contact_phone: '',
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
        courses_offered: [], payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
        logo_url: '', signature_url: '' 
    });
    setOriginalPaymentData(null); // Reset snapshot for new school
    setIsEditing(false);
    setShowForm(true);
  };

  const openEditForm = (school) => {
    let parsedCourses = [];
    try { parsedCourses = typeof school.courses_offered === 'string' ? JSON.parse(school.courses_offered) : school.courses_offered; } catch(e){}
    
    // TAKE A SNAPSHOT OF SENSITIVE PAYMENT DATA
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

      try {
          const saveRes = await fetch(url, {
              method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(formData)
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
      
      let requiresOtp = false;

      // Rule 1: Always verify brand new schools
      if (!isEditing) {
          requiresOtp = true;
      } 
      // Rule 2: If editing, check if any sensitive payment details were changed
      else if (originalPaymentData) {
          if (
              formData.payment_mode !== originalPaymentData.payment_mode ||
              formData.upi_id !== originalPaymentData.upi_id ||
              formData.bank_account_no !== originalPaymentData.bank_account_no ||
              formData.bank_ifsc !== originalPaymentData.bank_ifsc ||
              formData.razorpay_key !== originalPaymentData.razorpay_key
          ) {
              requiresOtp = true;
          }
      }

      // NO SENSITIVE CHANGES? BYPASS OTP AND SAVE IMMEDIATELY.
      if (!requiresOtp) {
          setLoading(true);
          await performDatabaseSave();
          return;
      }

      // SENSITIVE CHANGES DETECTED? TRIGGER OTP WORKFLOW.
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
  // OTP VERIFIER (RUNS ONLY IF OTP WAS REQUIRED)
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

          // OTP verified perfectly, proceed to database save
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

  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `https://cfac.in/api${url}`) : null;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/schools/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, MdAddBox, MdClose, MdEdit, MdDeleteOutline, 
  MdContentCopy, MdLocationOn, MdHistory, MdSchool, 
  MdOutlinePayment, MdSecurity, MdWarningAmber, MdCheckCircle, MdInfoOutline,
  MdPalette, MdAccountBalance, MdPerson, MdGroup, MdMessage, MdSend,
  MdVisibility, MdFilterList, MdPhone, MdEmail
} from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';

export default function ManageSchools() {
  const [schools, setSchools] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Store raw data and unique streams separately for dynamic filtering
  const [rawStreamsData, setRawStreamsData] = useState([]); 
  const [availableStreams, setAvailableStreams] = useState([]); 
  const [availableCourses, setAvailableCourses] = useState([]); 
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copiedId, setCopiedId] = useState(null); 
  const [copiedAddressId, setCopiedAddressId] = useState(null); 
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRM, setFilterRM] = useState('');

  // Form & View State
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [viewDetailsSchool, setViewDetailsSchool] = useState(null);
  const [originalPaymentData, setOriginalPaymentData] = useState(null);

  const [formData, setFormData] = useState({
    id: null, name: '', code: '', city: '', state: '', 
    principal_name: '', contact_email: '', contact_phone: '',
    postal_address: '', 
    features_config: { primary_rm: '', followers: [] }, 
    streams_offered: [], 
    courses_offered: [], 
    payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
    logo_url: '', signature_url: ''
  });

  // OTP Verification State
  const [otpModal, setOtpModal] = useState({ show: false, otpInput: '', isVerifying: false });

  // --- MASTER TIMELINE STATES ---
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [activeTimelineSchool, setActiveTimelineSchool] = useState(null);
  const [schoolTimeline, setSchoolTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState('All'); // <--- ADD THIS LINE

  // New CRM Remark State
  const [remarkForm, setRemarkForm] = useState({ category: 'Conversation', text: '', conversedWith: '', otherCategory: '' });
  const [isSubmittingRemark, setIsSubmittingRemark] = useState(false);

  useEffect(() => {
    // Attempt to load current user for RBAC
    const userStr = localStorage.getItem('cfac_user'); // MUST BE 'cfac_user'
    if (userStr) {
        try { setCurrentUser(JSON.parse(userStr)); } catch(e){}
    }

    fetchSchools();
    fetchDynamicCourses();
    fetchAdmins();
  }, []);

  // Determine if logged-in user is Chief Admin (ID: 1)
  const isChiefAdmin = Number(currentUser?.id) === 1;
  
  // --- NEW: Bulletproof Admin Name Lookup ---
  const currentAdminName = currentUser?.name || currentUser?.full_name || 
        admins.find(a => String(a.id) === String(currentUser?.id))?.full_name || 
        'Admin';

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

  // SMART COURSE SELECTION LOGIC
  const handleStreamToggle = (stream) => {
      const currentStreams = [...(formData.streams_offered || [])];
      let newStreams;
      let newCourses = [...(formData.courses_offered || [])];
      
      if (currentStreams.includes(stream)) {
          // REMOVE STREAM
          newStreams = currentStreams.filter(s => s !== stream);
          // Remove associated courses
          newCourses = newCourses.filter(course => !(course.startsWith(`${stream} - `) || course === stream));
      } else {
          // ADD STREAM
          newStreams = [...currentStreams, stream];
          // Auto-select all courses matching this stream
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
              setMessage("Upload failed. Check backend API configuration.");
          }
      } catch (err) {
          console.error(err);
          setMessage("Network error during upload.");
      }
  };

  // RM & Followers Handlers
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
        postal_address: '', features_config: { primary_rm: '', followers: [] }, 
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
          followers: parsedFeatures.followers || []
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
      const url = isEditing ? `https://cfac.in/api/schools/${formData.id}` : 'https://cfac.in/api/schools';
      const method = isEditing ? 'PUT' : 'POST';

      // Create a clean copy of formData
      const payloadToSave = { ...formData };

      // Ensure features_config exists and merge the postal address safely
      const currentFeatures = payloadToSave.features_config || {};
      
      // Only merge the address if it exists, otherwise keep what's already in the config
      payloadToSave.features_config = {
          ...currentFeatures,
          postal_address: formData.postal_address ? formData.postal_address : (currentFeatures.postal_address || '')
      };

      // Remove the top-level postal_address to avoid confusing the backend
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
      setTimelineFilter('All'); // <--- ADD THIS TO RESET FILTER
      setRemarkForm({ category: 'Conversation', text: '', conversedWith: '', otherCategory: '' });
      
      try {
          const res = await fetch(`https://cfac.in/api/schools/${school.code}/master-timeline`);
          if (res.ok) {
              setSchoolTimeline(await res.json());
          } else {
              setSchoolTimeline([]);
          }
      } catch (err) {
          console.error("Network error fetching timeline:", err);
          setSchoolTimeline([]);
      } finally {
          setTimelineLoading(false);
      }
  };

  const submitTimelineRemark = async (e) => {
      e.preventDefault();
      if (!remarkForm.text.trim()) return;
      setIsSubmittingRemark(true);

      // --- BULLETPROOF LOCAL STORAGE READ ---
      let realAdminName = 'Admin';
      try {
          const storedUser = localStorage.getItem('cfac_user');
          if (storedUser) {
              const parsed = JSON.parse(storedUser);
              realAdminName = parsed.name || parsed.full_name || 'Admin';
          }
      } catch(err) {}

      const finalCategory = remarkForm.category === 'Others' ? remarkForm.otherCategory : remarkForm.category;

      const payload = {
          category: finalCategory,
          conversed_with: remarkForm.category === 'Conversation' ? remarkForm.conversedWith : '',
          text: remarkForm.text,
          added_by: realAdminName // <--- Guarantees the backend gets the real name
      };

      try {
          const res = await fetch(`https://cfac.in/api/schools/${activeTimelineSchool.code}/timeline`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          
          if (res.ok) {
              let formattedText = `[${payload.category}] ${payload.text}`;
              if (payload.conversed_with) {
                  formattedText = `[${payload.category} with: ${payload.conversed_with}]\n${payload.text}`;
              }
              
              const newLog = {
                  date: new Date().toISOString(),
                  text: formattedText,
                  addedBy: realAdminName, // <--- Fixes the UI instantly
                  source: 'CRM Remark'
              };

              setSchoolTimeline(prev => [newLog, ...prev]);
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

  // --- FILTERING LOGIC ---
  const filteredSchools = schools.filter(school => {
      let config = {};
      try { config = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch(e){}
      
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

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/streams/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StreamsDashboard() {
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null); 
  
  // 👉 NEW: State to manage the active table filter
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  
  const [formData, setFormData] = useState({ name: '', category: '', duration_months: 12 });

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    try {
      const response = await fetch('https://cfac.in/api/streams');
      if (response.ok) setStreams(await response.json());
    } catch (error) {
      console.error("API Error fetching streams:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTextChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const getAdminDetails = () => {
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      return {
          admin_name: currentUser.name || currentUser.full_name || 'Admin',
          admin_email: currentUser.email || 'System'
      };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { admin_name, admin_email } = getAdminDetails();

    const url = editId ? `https://cfac.in/api/streams/${editId}` : 'https://cfac.in/api/streams';
    const method = editId ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            ...formData,
            admin_name, 
            admin_email
        })
      });

      if (response.ok) {
        alert(editId ? 'Course updated successfully!' : 'Stream created successfully!');
        setShowForm(false);
        setEditId(null);
        setFormData({ name: '', category: '', duration_months: 12 });
        fetchStreams(); 
      }
    } catch (err) {
      alert('Could not connect to server.');
    }
  };

  const handleEdit = (stream) => {
      setFormData({ name: stream.name, category: stream.category, duration_months: stream.duration_months });
      setEditId(stream.id);
      setShowForm(true);
  };

  const handleDelete = async (id, name) => {
      if (!confirm(`Are you sure you want to permanently delete: ${name}?`)) return;
      const { admin_name, admin_email } = getAdminDetails();
      try {
          const response = await fetch(`https://cfac.in/api/streams/${id}?admin_name=${encodeURIComponent(admin_name)}&admin_email=${encodeURIComponent(admin_email)}`, {
              method: 'DELETE'
          });
          if (response.ok) {
              fetchStreams();
          } else {
              alert('Failed to delete course.');
          }
      } catch (e) { console.error(e); }
  };

  // 👉 NEW: Extract unique categories for the filter and the datalist autocomplete
  const uniqueCategories = [...new Set(streams.map(s => s.category).filter(Boolean))];

  // 👉 NEW: Filter the streams based on the selected dropdown value
  const filteredStreams = selectedCategoryFilter === 'All' 
    ? streams 
    : streams.filter(stream => stream.category === selectedCategoryFilter);

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/students/old-page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function StudentsDashboard() {
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [streamsData, setStreamsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState('add'); 
  const [editId, setEditId] = useState(null);
  
  const [activeTab, setActiveTab] = useState('Active'); 
  const [processingId, setProcessingId] = useState(null);

  // --- NEW: SEARCH & FILTER STATES ---
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterStream, setFilterStream] = useState('');
  const [filterCourse, setFilterCourse] = useState('');

  // UPDATED: Added all missing database fields
  const initialFormState = {
      name: '', email: '', school_code: '', class_grade: '', stream: '', contact_phone: '',
      father_name: '', mother_name: '', gender: '', dob: '', father_occupation: '',
      mother_occupation: '', address: '', age_proof_type: 'Birth Certificate',
      password: Math.random().toString(36).slice(-6),
      photo: null, age_proof: null
  };
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => { 
      fetchData(); 
  }, []);

  const fetchData = async () => {
    try {
        const [studentsRes, schoolsRes, streamsRes] = await Promise.all([
            fetch('https://cfac.in/api/students'),
            fetch('https://cfac.in/api/schools'),
            fetch('https://cfac.in/api/streams')
        ]);
        if(studentsRes.ok) setStudents(await studentsRes.json());
        if(schoolsRes.ok) setSchools(await schoolsRes.json());
        if(streamsRes.ok) setStreamsData(await streamsRes.json());
    } catch(err) {
        console.error("Failed to fetch data:", err);
    } finally { 
        setLoading(false); 
    }
  };

  const handleTextChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  
  // Handle File Uploads specifically
  const handleFileChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.files[0] });

  // --- EXISTING LOGIC: FORM DROPDOWNS ---
  const getAvailableCourses = () => {
      const selectedSchool = schools.find(s => s.code === formData.school_code);
      if (!selectedSchool || !selectedSchool.courses_offered) return [];
      
      let allCourses = [];
      try {
          let raw = selectedSchool.courses_offered;
          while (typeof raw === 'string') {
              try { raw = JSON.parse(raw); } catch(e) { break; }
          }
          if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
              let joined = raw.join('');
              try { raw = JSON.parse(joined); } 
              catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
          }
          if (Array.isArray(raw)) {
              allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
          } else if (typeof raw === 'string') {
              allCourses = [raw];
          }
      } catch(e) {}

      if (formData.stream) {
          return allCourses.filter(c => c.startsWith(formData.stream + " - ")).map(c => c.split(" - ")[1]);
      }
      return allCourses.map(c => c.includes(" - ") ? c.split(" - ")[1] : c);
  };

  const getAvailableStreams = () => {
      const selectedSchool = schools.find(s => s.code === formData.school_code);
      if (!selectedSchool || !selectedSchool.courses_offered) return [];
      
      let allCourses = [];
      try {
          let raw = selectedSchool.courses_offered;
          while (typeof raw === 'string') {
              try { raw = JSON.parse(raw); } catch(e) { break; }
          }
          if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
              let joined = raw.join('');
              try { raw = JSON.parse(joined); } 
              catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
          }
          if (Array.isArray(raw)) {
              allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
          } else if (typeof raw === 'string') {
              allCourses = [raw];
          }
      } catch(e) {}

      const streams = allCourses.map(c => c.includes(" - ") ? c.split(" - ")[0] : "General");
      return [...new Set(streams)];
  };

  // --- NEW LOGIC: FILTER DROPDOWNS ---
  const getFilterStreams = () => {
      if (!filterSchool) return [];
      const selectedSchool = schools.find(s => s.code === filterSchool);
      if (!selectedSchool || !selectedSchool.courses_offered) return [];
      
      let allCourses = [];
      try {
          let raw = selectedSchool.courses_offered;
          while (typeof raw === 'string') {
              try { raw = JSON.parse(raw); } catch(e) { break; }
          }
          if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
              let joined = raw.join('');
              try { raw = JSON.parse(joined); } catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
          }
          if (Array.isArray(raw)) {
              allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
          } else if (typeof raw === 'string') {
              allCourses = [raw];
          }
      } catch(e) {}

      const streams = allCourses.map(c => c.includes(" - ") ? c.split(" - ")[0] : "General");
      return [...new Set(streams)];
  };

  const getFilterCourses = () => {
      if (!filterSchool) return [];
      const selectedSchool = schools.find(s => s.code === filterSchool);
      if (!selectedSchool || !selectedSchool.courses_offered) return [];
      
      let allCourses = [];
      try {
          let raw = selectedSchool.courses_offered;
          while (typeof raw === 'string') {
              try { raw = JSON.parse(raw); } catch(e) { break; }
          }
          if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
              let joined = raw.join('');
              try { raw = JSON.parse(joined); } catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
          }
          if (Array.isArray(raw)) {
              allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
          } else if (typeof raw === 'string') {
              allCourses = [raw];
          }
      } catch(e) {}

      if (filterStream) {
          return allCourses.filter(c => c.startsWith(filterStream + " - ")).map(c => c.split(" - ")[1]);
      }
      return allCourses.map(c => c.includes(" - ") ? c.split(" - ")[1] : c);
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      
      if (!formData.name || !formData.school_code || !formData.class_grade || !formData.contact_phone || !formData.email) {
          alert("Please fill out all required fields including Email (marked with *).");
          return;
      }

      const submitData = new FormData();
      Object.keys(formData).forEach(key => {
          if (formData[key] !== null) {
              submitData.append(key, formData[key]);
          }
      });
      
      if (formMode === 'add') submitData.append('enrollment_status', 'Active'); 
      
      const url = formMode === 'add' ? 'https://cfac.in/api/students' : `https://cfac.in/api/students/${editId}`;
      const method = formMode === 'add' ? 'POST' : 'PUT';

      try {
          const res = await fetch(url, { method, body: submitData });
          if(res.ok) {
              alert(formMode === 'add' ? 'Student Registered Successfully!' : 'Student Updated Successfully!');
              setShowForm(false); 
              fetchData();
          } else {
              const errData = await res.json().catch(() => ({}));
              alert(`Failed to save: ${errData.error || 'Server error, please check connection.'}`);
          }
      } catch(err) { 
          alert("Network Error. Could not connect to the backend server."); 
          console.error(err);
      }
  };

  const handleEdit = (student) => {
      setFormMode('edit'); 
      setEditId(student.id);
      
      let safeDob = '';
      if (student.dob) {
          try { safeDob = new Date(student.dob).toISOString().split('T')[0]; } catch(e) { safeDob = ''; }
      }

      setFormData({
          name: student.name || '', email: student.email || '', school_code: student.school_code || '', 
          class_grade: student.class_grade || '', stream: student.stream || '', contact_phone: student.contact_phone || '', 
          father_name: student.father_name || '', mother_name: student.mother_name || '', gender: student.gender || '', 
          dob: safeDob, father_occupation: student.father_occupation || '', mother_occupation: student.mother_occupation || '',
          address: student.address || '', age_proof_type: student.age_proof_type || 'Birth Certificate', password: student.password || '',
          photo: null, age_proof: null // Reset files so it doesn't overwrite unless explicitly selected
      });
      setShowForm(true);
      window.scrollTo(0,0);
  };

  const handleDelete = async (id) => {
      if(window.confirm("WARNING: Delete this student permanently? This destroys historical data. Consider Suspending them instead!")) {
          const res = await fetch(`https://cfac.in/api/students/${id}`, { method: 'DELETE' });
          if(res.ok) fetchData();
      }
  };

  const handleApprove = async (student) => {
      if(!window.confirm(`Approve ${student.name} for enrollment in ${student.class_grade}? This will generate their invoices and trigger the welcome email.`)) return;
      
      setProcessingId(student.id);
      try {
          const res = await fetch(`https://cfac.in/api/students/${student.id}/approve`, { method: 'PUT' });
          if(res.ok) {
              alert("Student Approved & Fees Generated! Email Sent.");
              fetchData();
          } else { alert("Approval failed on the server."); }
      } catch(err) { alert("Network Error during approval."); 
      } finally { setProcessingId(null); }
  };

  const handleDisable = async (id) => {
      if(window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
          try {
              const res = await fetch(`https://cfac.in/api/students/${id}/disable`, { method: 'PUT' });
              if(res.ok) { alert("Student ID Suspended Successfully."); fetchData(); } 
              else { alert("Failed to suspend student."); }
          } catch(e) { alert("Network error."); }
      }
  };

  const handleEnable = async (id) => {
      if(window.confirm("Reactivate this student account and restore portal access?")) {
          try {
              const res = await fetch(`https://cfac.in/api/students/${id}/enable`, { method: 'PUT' });
              if(res.ok) { alert("Student ID Reactivated Successfully."); fetchData(); } 
              else { alert("Failed to reactivate student."); }
          } catch(e) { alert("Network error."); }
      }
  };

  // --- SMART FILTER & SEARCH ENGINE ---
  let filteredStudents = students;

  if (searchTerm.trim() !== '') {
      // Global Search Overrides Dropdowns
      const term = searchTerm.toLowerCase();
      filteredStudents = students.filter(s => 
          (s.name && s.name.toLowerCase().includes(term)) ||
          (s.registration_no && s.registration_no.toLowerCase().includes(term)) ||
          (s.father_name && s.father_name.toLowerCase().includes(term))
      );
  } else {
      // Apply Dropdown Filters
      if (filterSchool) filteredStudents = filteredStudents.filter(s => s.school_code === filterSchool);
      if (filterStream) filteredStudents = filteredStudents.filter(s => s.stream === filterStream);
      if (filterCourse) filteredStudents = filteredStudents.filter(s => s.class_grade === filterCourse);
  }

  // --- STUDENT CATEGORIZATION ---
  const activeStudents = filteredStudents.filter(s => s.enrollment_status === 'Active');
  const pendingStudents = filteredStudents.filter(s => s.enrollment_status === 'Pending');
  const disabledStudents = filteredStudents.filter(s => s.enrollment_status === 'Disabled');

  let displayStudents = activeStudents;
  if (activeTab === 'Pending') displayStudents = pendingStudents;
  if (activeTab === 'Disabled') displayStudents = disabledStudents;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/students/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';

export default function StudentsDashboard() {
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [streamsData, setStreamsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState('add'); 
  const [editId, setEditId] = useState(null);
  
  const [activeTab, setActiveTab] = useState('Active'); 
  const [processingId, setProcessingId] = useState(null);

  // --- SEARCH & FILTER STATES ---
  const [searchInput, setSearchInput] = useState(''); 
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterStream, setFilterStream] = useState('');
  const [filterCourse, setFilterCourse] = useState('');

  // --- INFINITE SCROLL & UI STATES ---
  const [visibleCount, setVisibleCount] = useState(50);
  const formRef = useRef(null); // Ref to handle smooth scrolling

  const initialFormState = {
      name: '', email: '', school_code: '', class_grade: '', stream: '', contact_phone: '',
      father_name: '', mother_name: '', gender: '', dob: '', father_occupation: '',
      mother_occupation: '', address: '', age_proof_type: 'Birth Certificate',
      password: Math.random().toString(36).slice(-6),
      photo: null, age_proof: null
  };
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => { 
      fetchData(); 
  }, []);

  // --- SEARCH DEBOUNCER ---
  useEffect(() => {
      const delayDebounceFn = setTimeout(() => {
          setSearchTerm(searchInput);
      }, 300);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/students/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FaClipboardCheck, FaTimes, FaCheckCircle, FaFileExcel, FaFilePdf } from 'react-icons/fa';

export default function StudentsDashboard() {
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [streamsData, setStreamsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState('add'); 
  const [editId, setEditId] = useState(null);
  
  const [activeTab, setActiveTab] = useState('Active'); 
  const [processingId, setProcessingId] = useState(null);

  // --- SEARCH & FILTER STATES ---
  const [searchInput, setSearchInput] = useState(''); 
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterStream, setFilterStream] = useState('');
  const [filterCourse, setFilterCourse] = useState('');

  // --- NEW: BULK SELECTION STATE ---
  const [selectedStudents, setSelectedStudents] = useState(new Set());
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  // --- INFINITE SCROLL & UI STATES ---
  const [visibleCount, setVisibleCount] = useState(50);
  const formRef = useRef(null); // Ref to handle smooth scrolling

  const initialFormState = {
      name: '', email: '', school_code: '', class_grade: '', stream: '', contact_phone: '',
      father_name: '', mother_name: '', gender: '', dob: '', father_occupation: '',
      mother_occupation: '', address: '', age_proof_type: 'Birth Certificate',
      password: Math.random().toString(36).slice(-6),
      photo: null, age_proof: null
  };
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => { 
      fetchData(); 
  }, []);

  // --- SEARCH DEBOUNCER ---
  useEffect(() => {
      const delayDebounceFn = setTimeout(() => {
          setSearchTerm(searchInput);
      }, 300);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/students/[id]/copy-page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function AdminStudentProfile() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id;

  const [student, setStudent] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchStudentData();
  }, [studentId]);

  const fetchStudentData = async () => {
      try {
          const res = await fetch('https://cfac.in/api/students');
          if (res.ok) {
              const data = await res.json();
              const foundStudent = data.find(s => s.id.toString() === studentId);
              setStudent(foundStudent);
              
              if (foundStudent) {
                  // Fetch their invoices too!
                  const invRes = await fetch(`https://cfac.in/api/invoices/${foundStudent.registration_no}`);
                  if (invRes.ok) setInvoices(await invRes.json());
              }
          }
      } catch (err) {
          console.error("Failed to load student", err);
      } finally {
          setLoading(false);
      }
  };

  const handleMarkPaidCash = async (invoiceId, amount, category) => {
      if(!window.confirm(`Mark ${category} (₹${amount}) as PAID via CASH at the school office?`)) return;
      
      setProcessingId(invoiceId);
      
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/pay`, { 
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ method: 'Cash (School Office)' }) // Tells backend it was offline
          });
          
          if (res.ok) {
              alert("Payment marked as successful!");
              fetchStudentData(); // Refresh the data
          } else {
              alert("Failed to update payment status.");
          }
      } catch(err) {
          alert("Network error.");
      } finally {
          setProcessingId(null);
      }
  };

  if (loading) {
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/students/[id]/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function AdminStudentProfile() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id;

  const [student, setStudent] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchStudentData();
  }, [studentId]);

  const fetchStudentData = async () => {
      try {
          const res = await fetch('https://cfac.in/api/students');
          if (res.ok) {
              const data = await res.json();
              const foundStudent = data.find(s => s.id.toString() === studentId);
              setStudent(foundStudent);
              
              if (foundStudent) {
                  // Fetch their invoices too!
                  const invRes = await fetch(`https://cfac.in/api/invoices/${foundStudent.registration_no}`);
                  if (invRes.ok) setInvoices(await invRes.json());
              }
          }
      } catch (err) {
          console.error("Failed to load student", err);
      } finally {
          setLoading(false);
      }
  };

  const handleMarkPaidCash = async (invoiceId, amount, category) => {
      if(!window.confirm(`Mark ${category} (₹${amount}) as PAID via CASH at the school office?`)) return;
      
      setProcessingId(invoiceId);
      
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/pay`, { 
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ method: 'Cash (School Office)' }) // Tells backend it was offline
          });
          
          if (res.ok) {
              alert("Payment marked as successful!");
              fetchStudentData(); // Refresh the data
          } else {
              alert("Failed to update payment status.");
          }
      } catch(err) {
          alert("Network error.");
      } finally {
          setProcessingId(null);
      }
  };

  if (loading) {
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/syllabus/page - Copy (2).jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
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
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaFilePdf, FaTrash, FaPlus 
} from 'react-icons/fa';

import { Document, Page, Text, View, StyleSheet, Image as PDFImage, Svg, Path, PDFDownloadLink } from '@react-pdf/renderer';

const appThemes = [
    { bg: "from-blue-600 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-50 text-blue-600 border-blue-100", pill: "bg-blue-600 text-white" },
    { bg: "from-emerald-500 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-50 text-emerald-600 border-emerald-100", pill: "bg-emerald-600 text-white" },
    { bg: "from-rose-500 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-50 text-rose-600 border-rose-100", pill: "bg-rose-600 text-white" },
    { bg: "from-amber-500 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-50 text-amber-600 border-amber-100", pill: "bg-amber-500 text-white" },
    { bg: "from-purple-600 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-50 text-purple-600 border-purple-100", pill: "bg-purple-600 text-white" }
];

const pdfStyles = StyleSheet.create({
    page: { backgroundColor: '#FFFFFF', fontFamily: 'Helvetica', paddingTop: 0, paddingBottom: 80 },
    hero: { backgroundColor: '#922B21', padding: 36, paddingBottom: 44 },
    heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    heroMain: { flexDirection: 'row', justifyContent: 'space-between' },
    heroTopText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, letterSpacing: 0.5, textTransform: 'uppercase', fontWeight: 'bold' },
    titleContainer: { flex: 1, paddingRight: 20 },
    badge: { backgroundColor: '#D4A017', color: '#1a1a1a', fontSize: 8, padding: '6 12', borderRadius: 3, alignSelf: 'flex-start', marginBottom: 16, textTransform: 'uppercase', fontWeight: 'extrabold', letterSpacing: 1.5 },
    title: { color: '#FFFFFF', fontSize: 34, fontFamily: 'Times-Roman', marginBottom: 12, textTransform: 'capitalize' },
    description: { color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 1.5, marginBottom: 24 },
    statsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    statBadge: { backgroundColor: 'rgba(255,255,255,0.15)', border: '1pt solid rgba(255,255,255,0.3)', color: '#FFFFFF', fontSize: 9, fontWeight: 'bold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    statBadgePrimary: { backgroundColor: '#FFFFFF', color: '#C0392B', fontSize: 9, fontWeight: 'extrabold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    logoContainer: { width: 140, height: 60, backgroundColor: 'rgba(255,255,255,0.95)', padding: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    logo: { width: '100%', height: '100%', objectFit: 'contain' },
    logoText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, marginTop: 8, textAlign: 'center', textTransform: 'uppercase', fontWeight: 'bold' },
    goldDivider: { height: 5, backgroundColor: '#D4A017' },
    content: { padding: 36 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    sectionNumber: { width: 32, height: 32, backgroundColor: '#C0392B', borderRadius: 8, color: '#FFFFFF', fontSize: 14, textAlign: 'center', paddingTop: 8, marginRight: 12, fontWeight: 'heavy' },
    sectionTitle: { fontSize: 14, fontWeight: 'extrabold', textTransform: 'uppercase', color: '#1a1a1a', letterSpacing: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
    moduleCard: { width: '48%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', border: '1pt solid #e9ecef', borderRadius: 6, padding: 12, marginBottom: 12 },
    moduleIconBox: { width: 28, height: 28, backgroundColor: '#C0392B', borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    moduleTitle: { fontSize: 10, fontWeight: 'bold', color: '#343a40', flex: 1 },
    moduleNumber: { backgroundColor: '#e9ecef', color: '#495057', fontSize: 8, fontWeight: 'extrabold', width: 18, height: 18, borderRadius: 9, textAlign: 'center', paddingTop: 4 },
    examCard: { width: '48%', border: '1pt solid #c6d4f5', borderRadius: 10, marginBottom: 16, overflow: 'hidden' },
    examHeader: { backgroundColor: '#2C3E8C', padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    examHeaderRed: { backgroundColor: '#922B21' },
    examSubtext: { color: 'rgba(255,255,255,0.8)', fontSize: 7, textTransform: 'uppercase', fontWeight: 'bold', marginBottom: 3 },
    examCategory: { color: '#FFFFFF', fontSize: 12, textTransform: 'uppercase', fontWeight: 'extrabold' },
    durationBadge: { backgroundColor: 'rgba(255,255,255,0.15)', padding: '6 10', borderRadius: 6, alignItems: 'center' },
    tableHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8f9fa', padding: '10 14', borderBottom: '1pt solid #e9ecef' },
    tableHeaderText: { fontSize: 8, fontWeight: 'bold', color: '#6c757d', textTransform: 'uppercase' },
    subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '12 14', borderBottom: '1pt solid #f1f3f5' },
    subjectName: { fontSize: 10, fontWeight: 'bold', color: '#212529' },
    subjectMarks: { backgroundColor: '#f1f4fb', color: '#2C3E8C', fontSize: 11, fontWeight: 'extrabold', padding: '6 12', borderRadius: 6, border: '1pt solid #c6d4f5' },
    subjectMarksRed: { backgroundColor: '#fdf3f3', color: '#C0392B', border: '1pt solid #f5c6c6' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '14 14', backgroundColor: '#eff2ff', borderTop: '2pt solid #2C3E8C' },
    totalRowRed: { backgroundColor: '#fef2f2', borderTop: '2pt solid #C0392B' },
    totalText: { fontSize: 10, textTransform: 'uppercase', color: '#1a2563', fontWeight: 'extrabold' },
    totalNumber: { fontSize: 14, color: '#2C3E8C', fontWeight: 'extrabold' },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1a1a2e', padding: '18 36', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    footerTextBold: { color: '#FFFFFF', fontSize: 10, fontWeight: 'extrabold', letterSpacing: 0.5 },
    footerTextLight: { color: 'rgba(255,255,255,0.6)', fontSize: 7, textTransform: 'uppercase', marginTop: 3 },
    footerRightText: { color: '#D4A017', fontSize: 9, fontWeight: 'extrabold', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 1 }
});

const SyllabusPDFDocument = ({ syllabus }) => {
    const exams = syllabus.exams || [];
    const examRows = [];
    for (let i = 0; i < exams.length; i += 2) {
        examRows.push(exams.slice(i, i + 2));
    }
    const courseName = syllabus.course_name ? syllabus.course_name.trim() : "";
    const isBeginnerCourse = courseName === "Beginner I" || courseName === "Beginner-II";

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/syllabus/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    FaAdjust, FaAppleAlt, FaBook, FaBookOpen, FaBrain, FaCube, FaCut, 
    FaDraftingCompass, FaEye, FaFeatherAlt, FaFillDrip, FaFont, FaGraduationCap, 
    FaHands, FaHandsHelping, FaHeart, FaLandmark, FaLeaf, FaLightbulb, FaMountain, 
    FaPaintBrush, FaPalette, FaPaw, FaPencilAlt, FaPencilRuler, FaPenFancy, FaPenNib, 
    FaPortrait, FaRecycle, FaRedo, FaRoute, FaSearch, FaSearchPlus, FaShapes, 
    FaSprayCan, FaTheaterMasks, FaTint, FaTree, FaUser, FaUserCircle, FaUserPlus, 
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, FaImages, FaObjectGroup, FaUserFriends,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaFilePdf, FaTrash, FaPlus 
} from 'react-icons/fa';

// --- REACT PDF IMPORTS ---
import { Document, Page, Text, View, StyleSheet, Image as PDFImage, Svg, Path, PDFDownloadLink } from '@react-pdf/renderer';

const appThemes = [
    { bg: "from-blue-600 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-50 text-blue-600 border-blue-100", pill: "bg-blue-600 text-white" },
    { bg: "from-emerald-500 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-50 text-emerald-600 border-emerald-100", pill: "bg-emerald-600 text-white" },
    { bg: "from-rose-500 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-50 text-rose-600 border-rose-100", pill: "bg-rose-600 text-white" },
    { bg: "from-amber-500 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-50 text-amber-600 border-amber-100", pill: "bg-amber-500 text-white" },
    { bg: "from-purple-600 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-50 text-purple-600 border-purple-100", pill: "bg-purple-600 text-white" }
];

// =========================================================================
// REACT-PDF STYLESHEET (The Vector Design) - UNTOUCHED
// =========================================================================
const pdfStyles = StyleSheet.create({
    page: { backgroundColor: '#FFFFFF', fontFamily: 'Helvetica', paddingTop: 0, paddingBottom: 80 },
    hero: { backgroundColor: '#922B21', padding: 36, paddingBottom: 44 },
    heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    heroMain: { flexDirection: 'row', justifyContent: 'space-between' },
    heroTopText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, letterSpacing: 0.5, textTransform: 'uppercase', fontWeight: 'bold' },
    titleContainer: { flex: 1, paddingRight: 20 },
    badge: { backgroundColor: '#D4A017', color: '#1a1a1a', fontSize: 8, padding: '6 12', borderRadius: 3, alignSelf: 'flex-start', marginBottom: 16, textTransform: 'uppercase', fontWeight: 'extrabold', letterSpacing: 1.5 },
    title: { color: '#FFFFFF', fontSize: 34, fontFamily: 'Times-Roman', marginBottom: 12, textTransform: 'capitalize' },
    description: { color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 1.5, marginBottom: 24 },
    statsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    statBadge: { backgroundColor: 'rgba(255,255,255,0.15)', border: '1pt solid rgba(255,255,255,0.3)', color: '#FFFFFF', fontSize: 9, fontWeight: 'bold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    statBadgePrimary: { backgroundColor: '#FFFFFF', color: '#C0392B', fontSize: 9, fontWeight: 'extrabold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    logoContainer: { width: 140, height: 60, backgroundColor: 'rgba(255,255,255,0.95)', padding: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    logo: { width: '100%', height: '100%', objectFit: 'contain' },
    logoText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, marginTop: 8, textAlign: 'center', textTransform: 'uppercase', fontWeight: 'bold' },
    goldDivider: { height: 5, backgroundColor: '#D4A017' },
    content: { padding: 36 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    sectionNumber: { width: 32, height: 32, backgroundColor: '#C0392B', borderRadius: 8, color: '#FFFFFF', fontSize: 14, textAlign: 'center', paddingTop: 8, marginRight: 12, fontWeight: 'heavy' },
    sectionTitle: { fontSize: 14, fontWeight: 'extrabold', textTransform: 'uppercase', color: '#1a1a1a', letterSpacing: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
    moduleCard: { width: '48%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', border: '1pt solid #e9ecef', borderRadius: 6, padding: 12, marginBottom: 12 },
    moduleIconBox: { width: 28, height: 28, backgroundColor: '#C0392B', borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    moduleTitle: { fontSize: 10, fontWeight: 'bold', color: '#343a40', flex: 1 },
    moduleNumber: { backgroundColor: '#e9ecef', color: '#495057', fontSize: 8, fontWeight: 'extrabold', width: 18, height: 18, borderRadius: 9, textAlign: 'center', paddingTop: 4 },
    examCard: { width: '48%', border: '1pt solid #c6d4f5', borderRadius: 10, marginBottom: 16, overflow: 'hidden' },
    examHeader: { backgroundColor: '#2C3E8C', padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    examHeaderRed: { backgroundColor: '#922B21' },
    examSubtext: { color: 'rgba(255,255,255,0.8)', fontSize: 7, textTransform: 'uppercase', fontWeight: 'bold', marginBottom: 3 },
    examCategory: { color: '#FFFFFF', fontSize: 12, textTransform: 'uppercase', fontWeight: 'extrabold' },
    durationBadge: { backgroundColor: 'rgba(255,255,255,0.15)', padding: '6 10', borderRadius: 6, alignItems: 'center' },
    tableHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8f9fa', padding: '10 14', borderBottom: '1pt solid #e9ecef' },
    tableHeaderText: { fontSize: 8, fontWeight: 'bold', color: '#6c757d', textTransform: 'uppercase' },
    subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '12 14', borderBottom: '1pt solid #f1f3f5' },
    subjectName: { fontSize: 10, fontWeight: 'bold', color: '#212529' },
    subjectMarks: { backgroundColor: '#f1f4fb', color: '#2C3E8C', fontSize: 11, fontWeight: 'extrabold', padding: '6 12', borderRadius: 6, border: '1pt solid #c6d4f5' },
    subjectMarksRed: { backgroundColor: '#fdf3f3', color: '#C0392B', border: '1pt solid #f5c6c6' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '14 14', backgroundColor: '#eff2ff', borderTop: '2pt solid #2C3E8C' },
    totalRowRed: { backgroundColor: '#fef2f2', borderTop: '2pt solid #C0392B' },
    totalText: { fontSize: 10, textTransform: 'uppercase', color: '#1a2563', fontWeight: 'extrabold' },
    totalNumber: { fontSize: 14, color: '#2C3E8C', fontWeight: 'extrabold' },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1a1a2e', padding: '18 36', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    footerTextBold: { color: '#FFFFFF', fontSize: 10, fontWeight: 'extrabold', letterSpacing: 0.5 },
    footerTextLight: { color: 'rgba(255,255,255,0.6)', fontSize: 7, textTransform: 'uppercase', marginTop: 3 },
    footerRightText: { color: '#D4A017', fontSize: 9, fontWeight: 'extrabold', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 1 }
});

// =========================================================================
// REACT-PDF DOCUMENT COMPONENT - UNTOUCHED
// =========================================================================
const SyllabusPDFDocument = ({ syllabus }) => {
    const exams = syllabus.exams || [];
    const examRows = [];
    for (let i = 0; i < exams.length; i += 2) {
        examRows.push(exams.slice(i, i + 2));
    }

    const courseName = syllabus.course_name ? syllabus.course_name.trim() : "";
    const isBeginnerCourse = courseName === "Beginner I" || courseName === "Beginner-II";

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/syllabus/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    FaAdjust, FaAppleAlt, FaBook, FaBookOpen, FaBrain, FaCube, FaCut, 
    FaDraftingCompass, FaEye, FaFeatherAlt, FaFillDrip, FaFont, FaGraduationCap, 
    FaHands, FaHandsHelping, FaHeart, FaLandmark, FaLeaf, FaLightbulb, FaMountain, 
    FaPaintBrush, FaPalette, FaPaw, FaPencilAlt, FaPencilRuler, FaPenFancy, FaPenNib, 
    FaPortrait, FaRecycle, FaRedo, FaRoute, FaSearch, FaSearchPlus, FaShapes, 
    FaSprayCan, FaTheaterMasks, FaTint, FaTree, FaUser, FaUserCircle, FaUserPlus, 
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, FaImages, FaObjectGroup, FaUserFriends,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaFilePdf, FaTrash, FaPlus,
    FaChevronDown, FaChevronUp, FaBullseye, FaChartLine, FaClipboardCheck, FaPenSquare, FaMusic, FaMicrophone 
} from 'react-icons/fa';

import { Document, Page, Text, View, StyleSheet, Image as PDFImage, Svg, Path, PDFDownloadLink } from '@react-pdf/renderer';

// Utility to safely parse JSON
const safeParse = (data) => {
    if (!data) return null;
    if (typeof data === 'string') {
        try { return JSON.parse(data); } catch (e) { return null; }
    }
    return data;
};

// STANDARD CERTIFICATE THEMES
const appThemes = [
    { bg: "from-blue-600 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-50 text-blue-600 border-blue-100", pill: "bg-blue-600 text-white" },
    { bg: "from-emerald-500 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-50 text-emerald-600 border-emerald-100", pill: "bg-emerald-600 text-white" },
    { bg: "from-rose-500 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-50 text-rose-600 border-rose-100", pill: "bg-rose-600 text-white" },
    { bg: "from-amber-500 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-50 text-amber-600 border-amber-100", pill: "bg-amber-500 text-white" },
    { bg: "from-purple-600 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-50 text-purple-600 border-purple-100", pill: "bg-purple-600 text-white" }
];

// DYNAMIC PERFORMING ARTS THEMES
const performingArtsThemes = [
    {
        pillBg: "bg-indigo-100", pillText: "text-indigo-700",
        headerBg: "from-slate-900 via-indigo-950 to-slate-900",
        badgeBg: "bg-indigo-500/20", badgeText: "text-indigo-200", badgeBorder: "border-indigo-400/30",
        iconText: "text-indigo-600", iconBg: "bg-indigo-50", iconBorder: "border-indigo-100",
        examHeaderBg: "from-indigo-950 to-slate-900", examHeaderText: "text-indigo-300",
        markBg: "bg-indigo-50", markText: "text-indigo-700", markBorder: "border-indigo-200",
        hoverBorder: "hover:border-indigo-300"
    },
    {
        pillBg: "bg-emerald-100", pillText: "text-emerald-700",
        headerBg: "from-slate-900 via-teal-950 to-slate-900",
        badgeBg: "bg-teal-500/20", badgeText: "text-teal-200", badgeBorder: "border-teal-400/30",
        iconText: "text-emerald-600", iconBg: "bg-emerald-50", iconBorder: "border-emerald-100",
        examHeaderBg: "from-teal-950 to-slate-900", examHeaderText: "text-teal-300",
        markBg: "bg-emerald-50", markText: "text-emerald-700", markBorder: "border-emerald-200",
        hoverBorder: "hover:border-emerald-300"
    },
    {
        pillBg: "bg-rose-100", pillText: "text-rose-700",
        headerBg: "from-slate-900 via-rose-950 to-slate-900",
        badgeBg: "bg-rose-500/20", badgeText: "text-rose-200", badgeBorder: "border-rose-400/30",
        iconText: "text-rose-600", iconBg: "bg-rose-50", iconBorder: "border-rose-100",
        examHeaderBg: "from-rose-950 to-slate-900", examHeaderText: "text-rose-300",
        markBg: "bg-rose-50", markText: "text-rose-700", markBorder: "border-rose-200",
        hoverBorder: "hover:border-rose-300"
    },
    {
        pillBg: "bg-amber-100", pillText: "text-amber-700",
        headerBg: "from-slate-900 via-orange-950 to-slate-900",
        badgeBg: "bg-orange-500/20", badgeText: "text-orange-200", badgeBorder: "border-orange-400/30",
        iconText: "text-amber-600", iconBg: "bg-amber-50", iconBorder: "border-amber-100",
        examHeaderBg: "from-orange-950 to-slate-900", examHeaderText: "text-orange-300",
        markBg: "bg-amber-50", markText: "text-amber-700", markBorder: "border-amber-200",
        hoverBorder: "hover:border-amber-300"
    },
    {
        pillBg: "bg-fuchsia-100", pillText: "text-fuchsia-700",
        headerBg: "from-slate-900 via-fuchsia-950 to-slate-900",
        badgeBg: "bg-fuchsia-500/20", badgeText: "text-fuchsia-200", badgeBorder: "border-fuchsia-400/30",
        iconText: "text-fuchsia-600", iconBg: "bg-fuchsia-50", iconBorder: "border-fuchsia-100",
        examHeaderBg: "from-fuchsia-950 to-slate-900", examHeaderText: "text-fuchsia-300",
        markBg: "bg-fuchsia-50", markText: "text-fuchsia-700", markBorder: "border-fuchsia-200",
        hoverBorder: "hover:border-fuchsia-300"
    },
    {
        pillBg: "bg-cyan-100", pillText: "text-cyan-700",
        headerBg: "from-slate-900 via-cyan-950 to-slate-900",
        badgeBg: "bg-cyan-500/20", badgeText: "text-cyan-200", badgeBorder: "border-cyan-400/30",
        iconText: "text-cyan-600", iconBg: "bg-cyan-50", iconBorder: "border-cyan-100",
        examHeaderBg: "from-cyan-950 to-slate-900", examHeaderText: "text-cyan-300",
        markBg: "bg-cyan-50", markText: "text-cyan-700", markBorder: "border-cyan-200",
        hoverBorder: "hover:border-cyan-300"
    }
];

const pdfStyles = StyleSheet.create({
    page: { backgroundColor: '#FFFFFF', fontFamily: 'Helvetica', paddingTop: 0, paddingBottom: 80 },
    hero: { backgroundColor: '#922B21', padding: 36, paddingBottom: 44 },
    heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    heroMain: { flexDirection: 'row', justifyContent: 'space-between' },
    heroTopText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, letterSpacing: 0.5, textTransform: 'uppercase', fontWeight: 'bold' },
    titleContainer: { flex: 1, paddingRight: 20 },
    badge: { backgroundColor: '#D4A017', color: '#1a1a1a', fontSize: 8, padding: '6 12', borderRadius: 3, alignSelf: 'flex-start', marginBottom: 16, textTransform: 'uppercase', fontWeight: 'extrabold', letterSpacing: 1.5 },
    title: { color: '#FFFFFF', fontSize: 34, fontFamily: 'Times-Roman', marginBottom: 12, textTransform: 'capitalize' },
    description: { color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 1.5, marginBottom: 24 },
    statsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    statBadge: { backgroundColor: 'rgba(255,255,255,0.15)', border: '1pt solid rgba(255,255,255,0.3)', color: '#FFFFFF', fontSize: 9, fontWeight: 'bold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    statBadgePrimary: { backgroundColor: '#FFFFFF', color: '#C0392B', fontSize: 9, fontWeight: 'extrabold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    
    metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 15 },
    metaBox: { backgroundColor: 'rgba(255,255,255,0.1)', padding: 8, borderRadius: 4, border: '1pt solid rgba(255,255,255,0.2)' },
    metaLabel: { fontSize: 6, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', marginBottom: 2 },
    metaValue: { fontSize: 10, color: '#ffffff', fontWeight: 'bold' },
    bulletRow: { flexDirection: 'row', marginBottom: 6, paddingLeft: 10, paddingRight: 20 },
    bullet: { width: 4, height: 4, backgroundColor: '#D4A017', borderRadius: 2, marginTop: 4, marginRight: 8 },
    bulletText: { fontSize: 10, color: '#4a5568', flex: 1, lineHeight: 1.4 },
    descText: { fontSize: 9, color: '#64748b', marginTop: 6, lineHeight: 1.4 },

    logoContainer: { width: 140, height: 60, backgroundColor: 'rgba(255,255,255,0.95)', padding: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    logo: { width: '100%', height: '100%', objectFit: 'contain' },
    logoText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, marginTop: 8, textAlign: 'center', textTransform: 'uppercase', fontWeight: 'bold' },
    goldDivider: { height: 5, backgroundColor: '#D4A017' },
    content: { padding: 36 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    sectionNumber: { width: 32, height: 32, backgroundColor: '#C0392B', borderRadius: 8, color: '#FFFFFF', fontSize: 14, textAlign: 'center', paddingTop: 8, marginRight: 12, fontWeight: 'heavy' },
    sectionTitle: { fontSize: 14, fontWeight: 'extrabold', textTransform: 'uppercase', color: '#1a1a1a', letterSpacing: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
    moduleCard: { width: '48%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', border: '1pt solid #e9ecef', borderRadius: 6, padding: 12, marginBottom: 12 },
    moduleIconBox: { width: 28, height: 28, backgroundColor: '#C0392B', borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    moduleTitle: { fontSize: 10, fontWeight: 'bold', color: '#343a40', flex: 1 },
    moduleNumber: { backgroundColor: '#e9ecef', color: '#495057', fontSize: 8, fontWeight: 'extrabold', width: 18, height: 18, borderRadius: 9, textAlign: 'center', paddingTop: 4 },
    examCard: { width: '48%', border: '1pt solid #c6d4f5', borderRadius: 10, marginBottom: 16, overflow: 'hidden' },
    examHeader: { backgroundColor: '#2C3E8C', padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    examHeaderRed: { backgroundColor: '#922B21' },
    examSubtext: { color: 'rgba(255,255,255,0.8)', fontSize: 7, textTransform: 'uppercase', fontWeight: 'bold', marginBottom: 3 },
    examCategory: { color: '#FFFFFF', fontSize: 12, textTransform: 'uppercase', fontWeight: 'extrabold' },
    durationBadge: { backgroundColor: 'rgba(255,255,255,0.15)', padding: '6 10', borderRadius: 6, alignItems: 'center' },
    tableHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8f9fa', padding: '10 14', borderBottom: '1pt solid #e9ecef' },
    tableHeaderText: { fontSize: 8, fontWeight: 'bold', color: '#6c757d', textTransform: 'uppercase' },
    subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '12 14', borderBottom: '1pt solid #f1f3f5' },
    subjectName: { fontSize: 10, fontWeight: 'bold', color: '#212529' },
    subjectMarks: { backgroundColor: '#f1f4fb', color: '#2C3E8C', fontSize: 11, fontWeight: 'extrabold', padding: '6 12', borderRadius: 6, border: '1pt solid #c6d4f5' },
    subjectMarksRed: { backgroundColor: '#fdf3f3', color: '#C0392B', border: '1pt solid #f5c6c6' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '14 14', backgroundColor: '#eff2ff', borderTop: '2pt solid #2C3E8C' },
    totalRowRed: { backgroundColor: '#fef2f2', borderTop: '2pt solid #C0392B' },
    totalText: { fontSize: 10, textTransform: 'uppercase', color: '#1a2563', fontWeight: 'extrabold' },
    totalNumber: { fontSize: 14, color: '#2C3E8C', fontWeight: 'extrabold' },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1a1a2e', padding: '18 36', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    footerTextBold: { color: '#FFFFFF', fontSize: 10, fontWeight: 'extrabold', letterSpacing: 0.5 },
    footerTextLight: { color: 'rgba(255,255,255,0.6)', fontSize: 7, textTransform: 'uppercase', marginTop: 3 },
    footerRightText: { color: '#D4A017', fontSize: 9, fontWeight: 'extrabold', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 1 }
});

const SyllabusPDFDocument = ({ syllabus }) => {
    const dbName = (syllabus.course_name || "").trim().toUpperCase();
    const displayTitle = (syllabus.meta?.display_title || "").trim().toUpperCase();
    const isDiploma = dbName.startsWith('D') || displayTitle.includes('DIPLOMA');

    const exams = syllabus.exams || [];
    const examRows = [];
    const chunkSize = isDiploma ? 1 : 2; 
    for (let i = 0; i < exams.length; i += chunkSize) {
        examRows.push(exams.slice(i, i + chunkSize));
    }
    
    const isBeginnerCourse = dbName === "BEGINNER I" || dbName === "BEGINNER-II";

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/system-management/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function SystemManagement() {
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('LOGS');
    const [admins, setAdmins] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    const [filterDate, setFilterDate] = useState('ALL');
    const [filterUser, setFilterUser] = useState('ALL');

    const [showAdminForm, setShowAdminForm] = useState(false);
    const [newAdmin, setNewAdmin] = useState({ full_name: '', email: '', password: '', role: 'Super Admin' });

    useEffect(() => {
        const init = async () => {
            const storedUser = localStorage.getItem('cfac_user');
            let parsedUser = null;
            if (storedUser) {
                try {
                    parsedUser = JSON.parse(storedUser);
                    setUser(parsedUser);
                    
                    if (parsedUser.id !== 1) {
                        window.location.href = '/dashboard';
                        return;
                    }
                } catch (e) {}
            }
            await fetchData();
        };
        init();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [adminRes, logRes] = await Promise.all([
                fetch('https://cfac.in/api/admins'),
                fetch('https://cfac.in/api/admin-logs')
            ]);
            if (adminRes.ok) setAdmins(await adminRes.json());
            if (logRes.ok) setLogs(await logRes.json());
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const recordAction = async (actionType, details) => {
        if (!user) return;
        try {
            await fetch('https://cfac.in/api/admin-logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_name: user.name || 'Admin',
                    admin_email: user.email || 'System',
                    action_type: actionType,
                    details: details
                })
            });
            fetchData(); 
        } catch (e) {}
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('https://cfac.in/api/admins', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newAdmin)
            });
            if (res.ok) {
                alert("New Administrator Created Successfully!");
                setShowAdminForm(false);
                recordAction("System Security", `Created a new admin account for ${newAdmin.full_name}`);
                setNewAdmin({ full_name: '', email: '', password: '', role: 'Super Admin' });
                fetchData();
            } else {
                alert("Failed to create admin.");
            }
        } catch (e) { alert("Network error."); }
    };

    const handleDeleteAdmin = async (id, name) => {
        if (!confirm(`Are you sure you want to revoke system access for ${name}?`)) return;
        try {
            const res = await fetch(`https://cfac.in/api/admins/${id}`, { method: 'DELETE' });
            if (res.ok) {
                recordAction("System Security", `Revoked access for administrator: ${name}`);
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error || "Failed to delete.");
            }
        } catch (e) {}
    };

    const getFilteredLogs = () => {
        let result = logs;
        if (filterUser !== 'ALL') result = result.filter(log => log.admin_name === filterUser);
        
        if (filterDate !== 'ALL') {
            const now = new Date();
            result = result.filter(log => {
                const logDate = new Date(log.timestamp);
                if (filterDate === 'TODAY') return logDate.toDateString() === now.toDateString();
                if (filterDate === 'THIS_MONTH') return logDate.getMonth() === now.getMonth() && logDate.getFullYear() === now.getFullYear();
                return true;
            });
        }
        return result;
    };

    const displayLogs = getFilteredLogs();
    const uniqueLogUsers = [...new Set(logs.map(l => l.admin_name))];

    // =======================================================================
    // EXPORT: NATIVE EXCEL (CSV) GENERATION
    // =======================================================================
    const handleExcelExport = () => {
        recordAction("Log Export", `Downloaded activity logs as Excel (${displayLogs.length} records)`);

        const headers = ['Date', 'Time', 'Administrator', 'IP Address', 'Action Module', 'Activity Description'];
        
        const csvRows = displayLogs.map(log => {
            const date = new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
            const time = new Date(log.timestamp).toLocaleTimeString();
            const logUser = `"${log.admin_name}"`; 
            const ip = log.ip_address || 'N/A';
            const action = `"${log.action_type}"`;
            const details = `"${(log.details || '').replace(/"/g, '""')}"`;

            return [date, time, logUser, ip, action, details].join(',');
        });

        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        
        link.setAttribute('href', url);
        link.setAttribute('download', `CFAC_Activity_Logs_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // =======================================================================
    // EXPORT: UPGRADED PREMIUM PDF GENERATOR 
    // =======================================================================
    const handlePdfExport = () => {
        recordAction("Log Export", `Generated PDF activity report (${displayLogs.length} records)`);

        const doc = new jsPDF('landscape'); // A4 Landscape
        
        const logoImg = new Image();
        logoImg.src = '/logo 2.png'; 

        logoImg.onload = () => generateDocument(doc, logoImg);
        logoImg.onerror = () => generateDocument(doc, null); 
    };

    const generateDocument = (doc, logoImg) => {
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;

        const tableColumn = ["Date & Time", "Administrator Details", "Action Module", "Activity Description"];
        const tableRows = [];

        displayLogs.forEach(log => {
            const date = new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
            const time = new Date(log.timestamp).toLocaleTimeString();
            tableRows.push([
                `${date}\n${time}`,
                `${log.admin_name}\nIP: ${log.ip_address || 'N/A'}`,
                (log.action_type || '').toUpperCase(),
                log.details || ''
            ]);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 45, // Started lower to give the header plenty of premium breathing room
            theme: 'grid',
            styles: {
                font: 'helvetica',
                fontSize: 9,
                cellPadding: 5,
                textColor: [51, 65, 85], // Slate-700
                lineColor: [226, 232, 240], // Slate-200
            },
            headStyles: {
                fillColor: [15, 23, 42], // Deep Slate-900 (Premium Dark Header)
                textColor: [255, 255, 255], 
                fontStyle: 'bold',
                halign: 'left'
            },
            alternateRowStyles: {
                fillColor: [248, 250, 252] // Very subtle Slate-50 alternating rows
            },
            columnStyles: {
                0: { cellWidth: 35 }, 
                1: { cellWidth: 50 },
                2: { cellWidth: 35 },
                3: { cellWidth: 'auto' } // Activity description naturally takes the remaining space
            },
            didDrawPage: function (data) {
                // --- PAGE HEADER ---
                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(15, 23, 42); // Slate-900
                doc.text("ADMINISTRATOR ACTIVITY LOGS", 14, 20);

                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(71, 85, 105); // Slate-500
                doc.text("Contemporary Foundation for Art & Craft (C.F.A.C)", 14, 26);

                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(100, 116, 139); // Slate-400
                doc.text(`Generated: ${new Date().toLocaleString('en-IN')}   |   Total Records: ${displayLogs.length}   |   Filters: User: ${filterUser} / Period: ${filterDate.replace('_', ' ')}`, 14, 32);

                // Insert CFAC Logo Perfectly Aligned to the Right Margin
                if (logoImg) {
                    const logoWidth = 35;
                    const logoHeight = 18;
                    const marginRight = 14;
                    doc.addImage(logoImg, 'PNG', pageWidth - marginRight - logoWidth, 12, logoWidth, logoHeight, '', 'FAST');
                }

                // Decorative Header Separator Line
                doc.setDrawColor(226, 232, 240); // Slate-200
                doc.setLineWidth(0.5);
                doc.line(14, 36, pageWidth - 14, 36);

                // --- PAGE FOOTER ---
                const footerText = `Securely Generated from My CFAC Portal • Confidential System Data • ${new Date().getFullYear()} © C.F.A.C`;
                doc.setFontSize(8);
                doc.setTextColor(148, 163, 184); // Slate-400
                doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });

                const pageStr = `Page ${doc.internal.getNumberOfPages()}`;
                doc.text(pageStr, pageWidth - 14, pageHeight - 10, { align: 'right' });
            },
            margin: { top: 45, bottom: 20, left: 14, right: 14 }
        });

        doc.save(`CFAC_Activity_Logs_${new Date().toISOString().slice(0,10)}.pdf`);
    };

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/system-management/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function SystemManagement() {
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('LOGS');
    const [admins, setAdmins] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false); // NEW: Silent refresh state

    const [filterDate, setFilterDate] = useState('ALL');
    const [filterUser, setFilterUser] = useState('ALL');
    const [timeAnalytics, setTimeAnalytics] = useState([]);

    const [showAdminForm, setShowAdminForm] = useState(false);
    const [newAdmin, setNewAdmin] = useState({ full_name: '', email: '', password: '', role: 'Super Admin' });

    useEffect(() => {
        const init = async () => {
            const storedUser = localStorage.getItem('cfac_user');
            let parsedUser = null;
            if (storedUser) {
                try {
                    parsedUser = JSON.parse(storedUser);
                    setUser(parsedUser);
                    
                    if (parsedUser.id !== 1) {
                        window.location.href = '/dashboard';
                        return;
                    }
                } catch (e) {}
            }
            setTimeout(() => {
                fetchData(false);
            }, 600);
        };
        init();
    }, []);

    // NEW: Accepts an isSilent parameter to refresh without flashing the whole screen
    const fetchData = async (isSilent = false) => {
        if (isSilent) setIsRefreshing(true);
        else setLoading(true);

        try {
            const [adminRes, logRes] = await Promise.all([
                fetch('https://cfac.in/api/admins', { cache: 'no-store' }),
                fetch('https://cfac.in/api/admin-logs', { cache: 'no-store' })
            ]);
            if (adminRes.ok) setAdmins(await adminRes.json());
            if (logRes.ok) {
                const fetchedLogs = await logRes.json();
                setLogs(fetchedLogs);
                generateTimeAnalytics(fetchedLogs); 
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
            setIsRefreshing(false);
        }
    };

    const generateTimeAnalytics = (allLogs) => {
        const moduleTimes = {};
        allLogs.forEach(log => {
            if (log.action_type === 'Module Telemetry') {
                const match = log.details.match(/\[(.*?)\]/);
                if (match) {
                    const mod = match[1];
                    let minutes = 0; let seconds = 0;
                    const minMatch = log.details.match(/(\d+)m/);
                    const secMatch = log.details.match(/(\d+)s/);
                    if (minMatch) minutes = parseInt(minMatch[1]);
                    if (secMatch) seconds = parseInt(secMatch[1]);
                    
                    const totalSecs = (minutes * 60) + seconds;
                    if (!moduleTimes[mod]) moduleTimes[mod] = 0;
                    moduleTimes[mod] += totalSecs;
                }
            }
        });

        let maxTime = 0;
        const analyticsArray = Object.keys(moduleTimes).map(mod => {
            if (moduleTimes[mod] > maxTime) maxTime = moduleTimes[mod];
            return { module: mod, seconds: moduleTimes[mod] };
        }).sort((a,b) => b.seconds - a.seconds).slice(0, 6); 

        setTimeAnalytics(analyticsArray.map(a => ({
            ...a,
            percent: maxTime > 0 ? (a.seconds / maxTime) * 100 : 0,
            display: a.seconds > 60 ? `${Math.floor(a.seconds/60)}m ${a.seconds%60}s` : `${a.seconds}s`
        })));
    };

    const recordAction = async (actionType, details) => {
        if (!user) return;
        try {
            await fetch('https://cfac.in/api/admin-logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_name: user.name || 'Admin',
                    admin_email: user.email || 'System',
                    action_type: actionType,
                    details: details
                })
            });
            fetchData(true); 
        } catch (e) {}
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('https://cfac.in/api/admins', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newAdmin)
            });
            if (res.ok) {
                alert("New Administrator Created Successfully!");
                setShowAdminForm(false);
                recordAction("System Security", `Created a new admin account for ${newAdmin.full_name}`);
                setNewAdmin({ full_name: '', email: '', password: '', role: 'Super Admin' });
                fetchData(true);
            } else {
                alert("Failed to create admin.");
            }
        } catch (e) { alert("Network error."); }
    };

    const handleDeleteAdmin = async (id, name) => {
        if (!confirm(`Are you sure you want to revoke system access for ${name}?`)) return;
        try {
            const res = await fetch(`https://cfac.in/api/admins/${id}`, { method: 'DELETE' });
            if (res.ok) {
                recordAction("System Security", `Revoked access for administrator: ${name}`);
                fetchData(true);
            } else {
                const err = await res.json();
                alert(err.error || "Failed to delete.");
            }
        } catch (e) {}
    };

    const getFilteredLogs = () => {
        let result = logs;
        if (filterUser !== 'ALL') result = result.filter(log => log.admin_name === filterUser);
        
        if (filterDate !== 'ALL') {
            const now = new Date();
            result = result.filter(log => {
                const logDate = new Date(log.timestamp);
                if (filterDate === 'TODAY') return logDate.toDateString() === now.toDateString();
                if (filterDate === 'THIS_MONTH') return logDate.getMonth() === now.getMonth() && logDate.getFullYear() === now.getFullYear();
                return true;
            });
        }
        return result;
    };

    const displayLogs = getFilteredLogs();
    const uniqueLogUsers = [...new Set(logs.map(l => l.admin_name))];

    const handleExcelExport = () => {
        recordAction("Log Export", `Downloaded activity logs as Excel (${displayLogs.length} records)`);
        const headers = ['Date', 'Time', 'Administrator', 'IP Address', 'Action Module', 'Activity Description'];
        
        const csvRows = displayLogs.map(log => {
            const date = new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
            const time = new Date(log.timestamp).toLocaleTimeString();
            const logUser = `"${log.admin_name}"`; 
            const ip = log.ip_address || 'N/A';
            const action = `"${log.action_type}"`;
            const details = `"${(log.details || '').replace(/"/g, '""')}"`;
            return [date, time, logUser, ip, action, details].join(',');
        });

        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        
        link.setAttribute('href', url);
        link.setAttribute('download', `CFAC_Activity_Logs_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // =======================================================================
    // FIX: PDF LAYOUT & UNICODE SANITIZER
    // =======================================================================
    const sanitizeForPdf = (text) => {
        if (!text) return '';
        // 1. Replace the diff arrow with standard ASCII so the PDF doesn't crash
        let cleaned = text.replace(/➔/g, '->'); 
        // 2. Strip out emojis (like ⏱️) which break the Helvetica font metrics
        cleaned = cleaned.replace(/[^\x00-\x7F]/g, ""); 
        return cleaned.trim();
    };

    const handlePdfExport = () => {
        recordAction("Log Export", `Generated PDF activity report (${displayLogs.length} records)`);
        const doc = new jsPDF('landscape'); 
        const logoImg = new Image();
        logoImg.src = '/logo 2.png'; 

        logoImg.onload = () => generateDocument(doc, logoImg);
        logoImg.onerror = () => generateDocument(doc, null); 
    };

    const generateDocument = (doc, logoImg) => {
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;

        const tableColumn = ["Date & Time", "Administrator Details", "Action Module", "Activity Description"];
        const tableRows = [];

        displayLogs.forEach(log => {
            const date = new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
            const time = new Date(log.timestamp).toLocaleTimeString();
            tableRows.push([
                `${date}\n${time}`,
                sanitizeForPdf(`${log.admin_name}\nIP: ${log.ip_address || 'N/A'}`),
                sanitizeForPdf((log.action_type || '').toUpperCase()),
                sanitizeForPdf(log.details || '')
            ]);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 50, 
            theme: 'grid',
            styles: {
                font: 'helvetica',
                fontSize: 9,
                cellPadding: 5,
                textColor: [51, 65, 85], 
                lineColor: [226, 232, 240], 
                overflow: 'linebreak' // Forces text to wrap beautifully instead of breaking out
            },
            headStyles: {
                fillColor: [15, 23, 42], 
                textColor: [255, 255, 255], 
                fontStyle: 'bold',
                halign: 'left'
            },
            alternateRowStyles: {
                fillColor: [248, 250, 252] 
            },
            columnStyles: {
                0: { cellWidth: 30 }, 
                1: { cellWidth: 45 },
                2: { cellWidth: 40 },
                3: { cellWidth: 150 } // Explicit width to prevent layout crashing on long diffs
            },
            didDrawPage: function (data) {
                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(15, 23, 42); 
                doc.text("ADMINISTRATOR ACTIVITY LOGS", 14, 20);

                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(71, 85, 105); 
                doc.text("Contemporary Foundation for Art & Craft (C.F.A.C)", 14, 26);

                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(100, 116, 139); 
                doc.text(`Generated: ${new Date().toLocaleString('en-IN')}   |   Total Records: ${displayLogs.length}   |   Filters: User: ${filterUser} / Period: ${filterDate.replace('_', ' ')}`, 14, 32);

                if (logoImg) {
                    const logoWidth = 35;
                    const logoHeight = 18;
                    const marginRight = 14;
                    doc.addImage(logoImg, 'PNG', pageWidth - marginRight - logoWidth, 12, logoWidth, logoHeight, '', 'FAST');
                }

                doc.setDrawColor(226, 232, 240); 
                doc.setLineWidth(0.5);
                doc.line(14, 36, pageWidth - 14, 36);

                const footerText = `Securely Generated from My CFAC Portal • Confidential System Data • ${new Date().getFullYear()} © C.F.A.C`;
                doc.setFontSize(8);
                doc.setTextColor(148, 163, 184); 
                doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });

                const pageStr = `Page ${doc.internal.getNumberOfPages()}`;
                doc.text(pageStr, pageWidth - 14, pageHeight - 10, { align: 'right' });
            },
            margin: { top: 50, bottom: 20, left: 14, right: 14 }
        });

        doc.save(`CFAC_Activity_Logs_${new Date().toISOString().slice(0,10)}.pdf`);
    };

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/system-operations/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState } from 'react';

export default function SystemOperations() {
    const [activeTab, setActiveTab] = useState('migration');
    
    // --- CSV Migration State ---
    const [uploadType, setUploadType] = useState('students'); 
    const [csvFile, setCsvFile] = useState(null);
    const [parsedData, setParsedData] = useState([]);
    const [uploadStatus, setUploadStatus] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [sendWelcomeEmails, setSendWelcomeEmails] = useState(true);

    // --- Session Promotion State ---
    const currentYear = new Date().getFullYear();
    const [currentSession, setCurrentSession] = useState(currentYear.toString()); 
    const [nextSession, setNextSession] = useState((currentYear + 1).toString()); 
    const [promoteOnlyPassed, setPromoteOnlyPassed] = useState(true);
    const [isPromoting, setIsPromoting] = useState(false);
    const [promotionLog, setPromotionLog] = useState('');

    // --- Unpromoted Management State ---
    const [skippedStudents, setSkippedStudents] = useState([]); 
    const [isLoadingSkipped, setIsLoadingSkipped] = useState(false);
    const [searchQ, setSearchQ] = useState('');
    const [filterStream, setFilterStream] = useState('');
    const [filterCourse, setFilterCourse] = useState('');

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

                // 1. MAPPING DICTIONARY: Add any Excel variations here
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
                    
                    // FIX 1: Split by comma, but ignore commas inside double quotes (for Addresses)
                    const rowData = rows[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
                    const parsedRow = {};
                    
                    headers.forEach((header, index) => {
                        const cleanHeader = header.trim().toLowerCase().replace(/ /g, '_');
                        let val = rowData[index] ? rowData[index].trim() : '';

                        // FIX 1.5: Remove the outer quotes that Google Sheets adds
                        if (val.startsWith('"') && val.endsWith('"')) {
                            val = val.substring(1, val.length - 1).trim();
                        }
                        val = val.replace(/""/g, '"');

                        // FIX 2: Intercept and format the course names
                        if (cleanHeader === 'class_grade') {
                            const upperVal = val.toUpperCase();
                            if (courseMapping[upperVal]) {
                                val = courseMapping[upperVal]; // Swap with dictionary value
                            } else {
                                // Fallback: Capitalize first letters just in case
                                val = val.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
                            }
                        }

                        parsedRow[cleanHeader] = val;
                    });
                    data.push(parsedRow);
                }
                setParsedData(data);
                setUploadStatus(`Found ${data.length} records ready for processing.`);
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
        setUploadStatus(`Processing 0 / ${parsedData.length}...`);
        let successCount = 0; let errorCount = 0;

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
    // 1. Replace all slashes with hyphens to standardize the format
    let standardizedDob = payload.dob.replace(/\//g, '-');
    
    // 2. Format to YYYY-MM-DD if it's currently DD-MM-YYYY
    if (standardizedDob.includes('-')) {
        const parts = standardizedDob.split('-');
        // If year is the last part (e.g. 15-08-2005)
        if (parts.length === 3 && parts[2].length === 4) {
            // Pad single digits with 0 (e.g., 5 becomes 05)
            const day = parts[0].padStart(2, '0');
            const month = parts[1].padStart(2, '0');
            payload.dob = `${parts[2]}-${month}-${day}`;
        } else if (parts.length === 3 && parts[0].length === 4) {
             // It's already YYYY-MM-DD, just ensure padding
             const month = parts[1].padStart(2, '0');
             const day = parts[2].padStart(2, '0');
             payload.dob = `${parts[0]}-${month}-${day}`;
        }
    }
}

                    Object.entries(payload).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== '') formData.append(key, value); });

                    const res = await fetch('https://cfac.in/api/students', { method: 'POST', body: formData });
                    if (!res.ok) throw new Error('Failed to save student');

                    if (sendWelcomeEmails && payload.email && payload.email !== '') {
                        await fetch('https://cfac.in/api/email/welcome-student', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email: payload.email, name: payload.name, registration_no: payload.registration_no, password: payload.password, school_code: payload.school_code })
                        }).catch(err => console.error('Email failed'));
                    }
                    successCount++;
                } else if (uploadType === 'schools') {
                    Object.entries(item).forEach(([key, value]) => { if(value) formData.append(key, value); });
                    const res = await fetch('https://cfac.in/api/schools', { method: 'POST', body: formData });
                    if (!res.ok) throw new Error('Failed to save school');
                    successCount++;
                }
                setUploadStatus(`Processing ${i + 1} / ${parsedData.length}...`);
            } catch (error) { errorCount++; }
        }
        setUploadStatus(`Migration Complete! Successfully added: ${successCount}. Errors: ${errorCount}.`);
        setIsUploading(false);
        if (errorCount === 0) { setParsedData([]); setCsvFile(null); document.getElementById('csv-upload-input').value = ''; }
    };

    // --- PROMOTION LOGIC ---
    const executePromotion = async () => {
        if (!window.confirm(`WARNING: Promote students from ${currentSession} to ${nextSession}?`)) return;
        setIsPromoting(true);
        setPromotionLog(`Initializing database connection...\nAnalyzing student academic records and exam results for ${currentSession}...`);
        
        try {
            const res = await fetch('https://cfac.in/api/system/promote-session', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ current_session: currentSession, next_session: nextSession, promote_only_passed: promoteOnlyPassed })
            });
            const data = await res.json();
            if (res.ok) {
                setPromotionLog(data.log); 
                fetchSkippedStudents(); // Auto-load skipped students after bulk promote
            } else {
                setPromotionLog(`❌ Error: ${data.error || 'Server rejected the request.'}`);
            }
        } catch (error) { setPromotionLog(`❌ Network Error.`); } finally { setIsPromoting(false); }
    };

    // --- MANUAL PROMOTION & UNPROMOTED FETCHING ---
    const fetchSkippedStudents = async () => {
        setIsLoadingSkipped(true);
        try {
            const res = await fetch(`https://cfac.in/api/system/skipped-students?session=${currentSession}`);
            if (res.ok) setSkippedStudents(await res.json());
        } catch (e) { alert("Failed to fetch unpromoted students."); } finally { setIsLoadingSkipped(false); }
    };

    const handleManualPromote = async (student) => {
        if (!window.confirm(`Attempt to manually promote ${student.name} to the next class?`)) return;
        try {
            const res = await fetch('https://cfac.in/api/system/manual-promote', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_id: student.id, session: currentSession })
            });
            const data = await res.json();
            if (res.ok) {
                alert(`✅ Success: ${data.message}`);
                // Remove the student from the local list instantly
                setSkippedStudents(prev => prev.filter(s => s.id !== student.id));
            } else {
                alert(`❌ ${data.error}`);
            }
        } catch (e) { alert("Network Error during manual promotion."); }
    };

    // --- FILTERING LOGIC ---
    const filteredSkipped = skippedStudents.filter(st => {
        const matchesQ = st.name.toLowerCase().includes(searchQ.toLowerCase()) || st.registration_no.toLowerCase().includes(searchQ.toLowerCase());
        const matchesStream = filterStream ? st.stream === filterStream : true;
        const matchesCourse = filterCourse ? st.class_grade === filterCourse : true;
        return matchesQ && matchesStream && matchesCourse;
    });

    const uniqueStreams = [...new Set(skippedStudents.map(s => s.stream).filter(Boolean))];
    const uniqueCourses = [...new Set(skippedStudents.map(s => s.class_grade).filter(Boolean))];

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/system-operations/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SystemOperations() {
    const [activeTab, setActiveTab] = useState('migration');
    
    // --- CSV Migration State ---
    const [uploadType, setUploadType] = useState('students'); 
    const [csvFile, setCsvFile] = useState(null);
    const [parsedData, setParsedData] = useState([]);
    const [uploadStatus, setUploadStatus] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [sendWelcomeEmails, setSendWelcomeEmails] = useState(true);

    // --- Session Promotion State ---
    const currentYear = new Date().getFullYear();
    const [currentSession, setCurrentSession] = useState(currentYear.toString()); 
    const [nextSession, setNextSession] = useState((currentYear + 1).toString()); 
    const [promoteOnlyPassed, setPromoteOnlyPassed] = useState(true);
    const [isPromoting, setIsPromoting] = useState(false);
    const [promotionLog, setPromotionLog] = useState('');

    // --- Unpromoted Management State ---
    const [skippedStudents, setSkippedStudents] = useState([]); 
    const [isLoadingSkipped, setIsLoadingSkipped] = useState(false);
    const [searchQ, setSearchQ] = useState('');
    const [filterStream, setFilterStream] = useState('');
    const [filterCourse, setFilterCourse] = useState('');

    // --- AI Translation Telemetry State ---
    const [targetUsage, setTargetUsage] = useState(0); 
    const [displayedUsage, setDisplayedUsage] = useState(0);
    const [realCharAdded, setRealCharAdded] = useState(0);
    const [lastSyncDate, setLastSyncDate] = useState('Loading Server Data...');
    
    // Updated limits
    const AI_LIMIT = 15000000; 
    const BASE_USAGE = 900000;

    useEffect(() => {
        const fetchRealTelemetry = async () => {
            try {
                const res = await fetch('https://cfac.in/api/telemetry/translation-usage');
                if (res.ok) {
                    const data = await res.json();
                    
                    const actualDbChars = data.real_char_count || 0;
                    setRealCharAdded(actualDbChars);
                    
                    // Total = Base 9.5 Cr + Actual Database Strings Length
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

        // Fetch immediately, then refresh every 30 seconds to keep the dashboard live
        fetchRealTelemetry();
        const interval = setInterval(fetchRealTelemetry, 30000);
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/dashboard/work-register/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useMemo, useEffect } from 'react';
import { 
  MdSearch, MdAddBox, MdClose, MdCheckCircle, MdOutlineAssignment, 
  MdPersonOutline, MdFilterList, MdOutlineAccessTime, MdRefresh, 
  MdInfoOutline, MdAssignmentTurnedIn, MdCancel, MdEdit, MdHistory,
  MdOutlineDomain, MdAttachFile, MdFlag, MdSend, MdWarningAmber, MdRestore
} from 'react-icons/md';

const API_BASE_URL = 'https://cfac.in';

// Helper to format ISO to HTML datetime-local input format
const formatForInput = (isoString) => isoString ? new Date(isoString).toISOString().slice(0,16) : '';

export default function WorkRegister() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [schools, setSchools] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [activeTab, setActiveTab] = useState('Pending'); 
  const [searchQuery, setSearchQuery] = useState('');
  
  // New States for Advanced Filtering
  const [selectedUserFilter, setSelectedUserFilter] = useState('All');
  const [searchRole, setSearchRole] = useState('All');
  
  // New State for School Search in the Form
  const [schoolSearchQuery, setSchoolSearchQuery] = useState('');
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  
  const [activeTask, setActiveTask] = useState(null);
  const [actionType, setActionType] = useState(''); 
  const [actionRemark, setActionRemark] = useState('');
  const [newTimelineNote, setNewTimelineNote] = useState('');

  const [formData, setFormData] = useState({
      id: null,
      title: '',
      description: '',
      priority: 'Medium',
      assigned_to: '',
      is_school_related: false,
      school_code: '',
      deadline: '',
      attachment: null
  });

  const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  // --- SECURITY CHECK ---
  const isSuperUser = currentUser?.name === 'Shubojit Das' || 
                      currentUser?.full_name === 'Shubojit Das' || 
                      currentUser?.role === 'Chief Administrator' || 
                      currentUser?.id === 1;

  useEffect(() => {
      const storedUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      setCurrentUser(storedUser);
      
      const loadInitialData = async () => {
          setLoading(true);
          try {
              const [tasksRes, usersRes, schoolsRes] = await Promise.all([
                  fetch(`${API_BASE_URL}/api/work-register`),
                  fetch(`${API_BASE_URL}/api/work-register/users`),
                  fetch(`${API_BASE_URL}/api/schools`)
              ]);
              
              if (tasksRes.ok) setTasks(await tasksRes.json());
              if (usersRes.ok) setUsers(await usersRes.json());
              if (schoolsRes.ok) setSchools(await schoolsRes.json());
          } catch (e) {
              console.error("Failed to load", e);
              showToast("Failed to connect to database.", "error");
          } finally {
              setLoading(false);
          }
      };
      loadInitialData();
  }, []);

  const openForm = (task = null) => {
      setSchoolSearchQuery(''); // Reset school search when opening form
      if (task) {
          setFormData({ 
              ...task, 
              deadline: formatForInput(task.deadline),
              attachment: null 
          });
      } else {
          setFormData({
              id: null, title: '', description: '', priority: 'Medium', 
              assigned_to: currentUser?.name || currentUser?.full_name || 'Admin', 
              is_school_related: false, school_code: '', deadline: '', attachment: null
          });
      }
      setIsFormOpen(true);
  };

  const handleSaveTask = async (e) => {
      e.preventDefault();
      const schoolDetails = schools.find(s => s.code === formData.school_code);
      const actualUser = currentUser?.name || currentUser?.full_name || 'Admin';
      
      const payload = new FormData();
      payload.append('id', formData.id || '');
      payload.append('title', formData.title);
      payload.append('description', formData.description);
      payload.append('priority', formData.priority);
      payload.append('assigned_to', formData.assigned_to);
      payload.append('is_school_related', formData.is_school_related);
      payload.append('school_code', formData.school_code);
      payload.append('school_name', schoolDetails ? schoolDetails.name : '');
      payload.append('deadline', formData.deadline ? new Date(formData.deadline).toISOString() : '');
      payload.append('admin_name', actualUser);
      if (formData.attachment) payload.append('attachment', formData.attachment);

      try {
          const res = await fetch(`${API_BASE_URL}/api/work-register`, { method: 'POST', body: payload });
          if (res.ok) {
              showToast(formData.id ? "Task updated." : "New task assigned.");
              setIsFormOpen(false);
              const refreshRes = await fetch(`${API_BASE_URL}/api/work-register`);
              setTasks(await refreshRes.json());
          } else {
              showToast("Failed to save task.", "error");
          }
      } catch(err) {
          showToast("Error saving task", "error");
      }
  };

  const openActionModal = (task, type) => {
      setActiveTask(task);
      setActionType(type);
      setActionRemark('');
      setIsActionModalOpen(true);
  };

  const handleProcessAction = async (e) => {
      e.preventDefault();
      if (!actionRemark.trim()) return showToast("Reason/Remarks are mandatory.", "error");
      const actualUser = currentUser?.name || currentUser?.full_name || 'Admin';

      try {
          const res = await fetch(`${API_BASE_URL}/api/work-register/${activeTask.id}/action`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  actionType, 
                  actionRemark, 
                  adminName: actualUser
              })
          });

          if (res.ok) {
              if (actionType === 'Reopen') {
                  await fetch(`${API_BASE_URL}/api/work-register/${activeTask.id}/timeline`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ text: `TASK REOPENED: ${actionRemark}`, adminName: actualUser })
                  });
              }

              showToast(`Task marked as ${actionType === 'Complete' ? 'Completed' : actionType === 'Reopen' ? 'Pending' : 'Rejected'}.`);
              setIsActionModalOpen(false);
              const refreshRes = await fetch(`${API_BASE_URL}/api/work-register`);
              setTasks(await refreshRes.json());
          } else {
              showToast("Failed to process action.", "error");
          }
      } catch(err) {
          showToast("Network error.", "error");
      }
  };

  const handleAddTimelineNote = async (e) => {
      e.preventDefault();
      if (!newTimelineNote.trim()) return;

      try {
          const res = await fetch(`${API_BASE_URL}/api/work-register/${activeTask.id}/timeline`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  text: newTimelineNote.trim(), 
                  adminName: currentUser?.name || currentUser?.full_name || 'Admin' 
              })
          });

          if (res.ok) {
              const data = await res.json();
              setTasks(tasks.map(t => t.id === activeTask.id ? { ...t, timeline: data.timeline } : t));
              setActiveTask({ ...activeTask, timeline: data.timeline }); 
              setNewTimelineNote('');
              showToast("Note added.");
          } else {
              showToast("Failed to save note.", "error");
          }
      } catch(err) {
          showToast("Failed to save note.", "error");
      }
  };

  const getTabCount = (tab) => {
      if (tab === 'School Tasks') {
          return tasks.filter(t => t.is_school_related === 1 || t.is_school_related === true).length;
      }
      return tasks.filter(t => t.status === tab && !(t.is_school_related === 1 || t.is_school_related === true)).length;
  };

  const filteredTasks = useMemo(() => {
      return tasks.filter(t => {
          // Tab Segregation Logic
          const isSchoolTask = t.is_school_related === 1 || t.is_school_related === true;
          if (activeTab === 'School Tasks') {
              if (!isSchoolTask) return false;
          } else {
              if (isSchoolTask) return false;
              if (t.status !== activeTab) return false;
          }

          // User Filter Logic
          if (selectedUserFilter !== 'All') {
              if (searchRole === 'Assigned To' && t.assigned_to !== selectedUserFilter) return false;
              if (searchRole === 'Assigned By' && t.created_by !== selectedUserFilter) return false;
              if (searchRole === 'All' && t.assigned_to !== selectedUserFilter && t.created_by !== selectedUserFilter) return false;
          }

          // Search Bar Logic
          if (searchQuery) {
              const query = searchQuery.toLowerCase();
              const matchesTitle = t.title?.toLowerCase().includes(query);
              const matchesDesc = t.description?.toLowerCase().includes(query);
              const matchesSchool = t.school_name?.toLowerCase().includes(query) || t.school_code?.toLowerCase().includes(query);
              
              let matchesName = false;
              if (searchRole === 'Assigned To' || searchRole === 'All') {
                  matchesName = matchesName || t.assigned_to?.toLowerCase().includes(query);
              }
              if (searchRole === 'Assigned By' || searchRole === 'All') {
                  matchesName = matchesName || t.created_by?.toLowerCase().includes(query);
              }

              if (!matchesTitle && !matchesDesc && !matchesSchool && !matchesName) return false;
          }
          return true;
      });
  }, [tasks, activeTab, searchQuery, selectedUserFilter, searchRole]);

  const getPriorityColor = (priority) => {
      switch(priority) {
          case 'Urgent': return 'bg-red-50 text-red-700 border-red-200';
          case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-200';
          case 'Low': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
          default: return 'bg-slate-50 text-slate-700 border-slate-200';
      }
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}

