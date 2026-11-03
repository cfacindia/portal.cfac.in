"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { 
  MdOutlineAccessTime, MdOutlineGrade, MdMenuBook, 
  MdAssignment, MdPalette, MdOutlineDraw, MdEventAvailable,
  MdLockOutline, MdInfoOutline, MdHistory, MdPendingActions, MdDoneAll 
} from 'react-icons/md';

// =========================================================================
// MOCK DATA 1: School Assignment Profile (Admin assigned)
// =========================================================================
const mockSchoolAssignedData = {
  schoolId: "AKN-101",
  assignedStreams: ["Art & Craft", "Fine Arts Diploma (FAD)"],
  assignedCourses: {
    "Art & Craft": ["Primary-I", "Primary-II", "1st Year", "2nd Year"], 
    "Fine Arts Diploma (FAD)": ["FAD-I", "FAD-II"]
  }
};

// =========================================================================
// MOCK DATA 2: Assessments List (Includes Completed, Active, Upcoming)
// =========================================================================
const mockAssessmentsList = [
  {
    id: "ass-099",
    title: "Previous Term Evaluation 2025",
    category: "Previous",
    status: "Completed",
    schoolCompleted: true,
    canViewStructure: false, 
    valid_from: "2025-05-01T09:00:00",
    valid_until: "2025-06-15T23:59:00",
    description: "Previous academic year term evaluation. Assessment finalized.",
    streams: {} 
  },
  {
    id: "ass-101",
    title: "1st Internal Assessment 2026",
    category: "1st Internal",
    status: "Active",
    schoolCompleted: false, 
    canViewStructure: true, 
    valid_from: "2026-10-01T09:00:00",
    valid_until: "2026-11-15T23:59:00",
    description: "First term practical evaluation covering foundational drawing, perspective, and applied design.",
    streams: {
      "Art & Craft": [
        { code: "PRM-101", course: "Primary-I", group: "Primary Level", discipline: "Drawing", topics: ["Lines", "2D Shapes", "Imaginary Objects/Humans", "Basic Birds"], task: "Execute best foundational shape or memory-based artwork live.", time: "30 mins", marks: 20 },
        { code: "PRM-102", course: "Primary-II", group: "Primary Level", discipline: "Drawing", topics: ["2D to 3D Shapes", "Household Objects", "Basic Human Figure"], task: "Execute best 2D to 3D object or human figure artwork live.", time: "30 mins", marks: 20 },
        { code: "PRM-103", course: "Primary-III", group: "Primary Level", discipline: "Drawing", topics: ["Humans in Daily Activities", "Imaginary Habitats"], task: "Execute best landscape or daily activity artwork live.", time: "30 mins", marks: 30 },
        { code: "JNR-201", course: "1st Year", group: "Junior & Senior", discipline: "Drawing", topics: ["1-Point Perspective Scene", "Vehicles"], task: "Execute best 1-point perspective scene.", time: "30 mins", marks: 20 },
        { code: "JNR-202", course: "2nd Year", group: "Junior & Senior", discipline: "Drawing", topics: ["3D Objects with Shadows", "2-Point Perspective Scene"], task: "Execute best 3D object shading.", time: "30 mins", marks: 20 },
      ],
      "Fine Arts Diploma (FAD)": [
        { code: "FAD-401", course: "FAD-I", group: "Diploma Level", discipline: "Drawing", topics: ["Full Body Proportions", "Complex Memory Composition"], task: "Execute best full-body proportion artwork.", time: "90 mins", marks: 50 },
        { code: "FAD-402", course: "FAD-II", group: "Diploma Level", discipline: "Drawing", topics: ["Structural Human Anatomy", "Angled Head Construction"], task: "Execute best structural human anatomy artwork.", time: "90 mins", marks: 50 }
      ]
    }
  },
  {
    id: "ass-102",
    title: "2nd Internal Assessment (Preview)",
    category: "2nd Internal",
    status: "Upcoming",
    schoolCompleted: false,
    canViewStructure: true,
    valid_from: "2026-12-01T09:00:00",
    valid_until: "2026-12-30T23:59:00",
    description: "Mid-session practical assessment focusing on color theory, medium control, and composition.",
    streams: {
      "Art & Craft": [
        { code: "PRM-101B", course: "Primary-I", group: "Primary Level", discipline: "Coloring", topics: ["Primary Color Mixing", "Pastel Shading"], task: "Color a provided line-art composition.", time: "45 mins", marks: 25 },
        { code: "JNR-201B", course: "1st Year", group: "Junior & Senior", discipline: "Painting", topics: ["Watercolor Washes", "Still Life with Drapery"], task: "Execute a basic still-life watercolor study.", time: "60 mins", marks: 30 }
      ]
    }
  }
];

export default function SchoolAssessmentsViewer() {
  const [loading, setLoading] = useState(true);
  
  // States
  const [selectedAssessmentId, setSelectedAssessmentId] = useState(mockAssessmentsList.find(a => a.status === 'Active')?.id || mockAssessmentsList[0].id);
  const [showAllAssessments, setShowAllAssessments] = useState(false);
  const [selectedStream, setSelectedStream] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("ALL");

  const activeAssessment = useMemo(() => {
    return mockAssessmentsList.find(a => a.id === selectedAssessmentId) || mockAssessmentsList[0];
  }, [selectedAssessmentId]);

  // Assessment Filtering Logic
  const visibleAssessments = useMemo(() => {
    if (showAllAssessments) return mockAssessmentsList;
    return mockAssessmentsList.filter(a => a.status === 'Active' || a.id === selectedAssessmentId);
  }, [showAllAssessments, selectedAssessmentId]);

  // Filter Streams based on School Assignment
  const availableStreams = useMemo(() => {
    if (!activeAssessment || !activeAssessment.streams) return [];
    const streamsInAss = Object.keys(activeAssessment.streams);
    return streamsInAss.filter(s => mockSchoolAssignedData.assignedStreams.includes(s));
  }, [activeAssessment]);

  useEffect(() => {
    if (availableStreams.length > 0) {
      setSelectedStream(availableStreams[0]);
      setSelectedCourse("ALL");
    } else {
      setSelectedStream("");
    }
  }, [activeAssessment, availableStreams]);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  // Filter Courses based on School Assignment
  const coursesInStream = useMemo(() => {
    if (!activeAssessment || !selectedStream || !activeAssessment.streams) return [];
    const allCourses = activeAssessment.streams[selectedStream] || [];
    const assignedCourses = mockSchoolAssignedData.assignedCourses[selectedStream] || [];
    return allCourses.filter(item => assignedCourses.includes(item.course));
  }, [activeAssessment, selectedStream]);

  const displayedSyllabuses = useMemo(() => {
    if (selectedCourse === "ALL") return coursesInStream;
    return coursesInStream.filter(item => item.course === selectedCourse);
  }, [coursesInStream, selectedCourse]);

  const getDeadlineInfo = (dateStr) => {
    if (!dateStr) return { formatted: "N/A", daysLeft: null, isUrgent: false };
    const due = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    
    const formatted = due.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

    if (diffDays < 0) return { formatted, daysLeft: "Closed", isUrgent: false };
    return {
      formatted,
      daysLeft: diffDays > 0 ? `${diffDays} days left` : "Closing today",
      isUrgent: diffDays <= 7
    };
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] w-full flex flex-col items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-semibold text-sm mt-3">Loading Assessments...</p>
      </div>
    );
  }

  // NOTE: Removed `pb-4` from the wrapper div to reduce bottom gap
  return (
    <div className="w-full bg-slate-50 text-slate-800">
      
      {/* =====================================================================
          STEP 1: ASSESSMENT SELECTION 
      ===================================================================== */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-5 sm:py-6">
        <div className="max-w-7xl mx-auto">
          
          <div className="mb-5 text-left">
            <span className="inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100 mb-2">
              Step 1 • Select Assessment Window
            </span>
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900">
              Evaluations & Syllabus
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">Select an assessment to view the structure tailored for your school.</p>
          </div>

          {/* Assessment Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {visibleAssessments.map((assessment) => {
              const isSelected = assessment.id === selectedAssessmentId;
              const deadline = getDeadlineInfo(assessment.valid_until);
              
              let statusColor = "bg-slate-100 text-slate-600 border-slate-200";
              let statusIcon = <MdHistory size={14} />;
              
              if (assessment.status === "Active") {
                statusColor = "bg-emerald-100 text-emerald-800 border-emerald-200";
                statusIcon = <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>;
              } else if (assessment.status === "Upcoming") {
                statusColor = "bg-amber-100 text-amber-800 border-amber-200";
                statusIcon = <MdPendingActions size={14} />;
              }

              return (
                <div
                  key={assessment.id}
                  onClick={() => setSelectedAssessmentId(assessment.id)}
                  className={`cursor-pointer rounded-xl p-4 border-2 transition-all flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-blue-50/50 border-blue-600 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase border ${statusColor}`}>
                        {statusIcon} {assessment.status}
                      </span>
                      
                      {assessment.schoolCompleted ? (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                          <MdDoneAll size={14} /> Submitted
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          Pending Submission
                        </span>
                      )}
                    </div>
                    
                    <h2 className={`text-base sm:text-lg font-extrabold leading-tight ${isSelected ? 'text-blue-950' : 'text-slate-900'}`}>
                      {assessment.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                      {assessment.description}
                    </p>
                  </div>

                  <div className={`flex items-center justify-between pt-2.5 border-t text-xs ${isSelected ? 'border-blue-200' : 'border-slate-100'}`}>
                    <div className="flex items-center gap-1.5 font-semibold text-slate-600">
                      <MdEventAvailable size={15} className={assessment.status === 'Active' ? 'text-rose-500' : 'text-slate-400'} />
                      <span>{assessment.status === 'Upcoming' ? 'Starts:' : 'Deadline:'}</span>
                      <span className="font-extrabold text-slate-800">{deadline.formatted}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Toggle Button for Desktop and Mobile */}
          {!showAllAssessments && mockAssessmentsList.length > visibleAssessments.length && (
            <div className="mt-4 flex justify-start">
              <button 
                onClick={() => setShowAllAssessments(true)}
                className="text-xs sm:text-sm font-bold text-blue-600 bg-blue-50/50 hover:bg-blue-100 px-4 py-2 rounded-lg border border-blue-100 transition-colors flex items-center gap-2"
              >
                <MdHistory size={16} /> Show Past & Upcoming Assessments
              </button>
            </div>
          )}
          {showAllAssessments && (
             <div className="mt-4 flex justify-start">
              <button 
                onClick={() => setShowAllAssessments(false)}
                className="text-xs sm:text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
              >
                 Show Active Only
              </button>
           </div>
          )}

        </div>
      </div>

      {/* =====================================================================
          CONDITIONAL RENDER: Admin Lock Check
      ===================================================================== */}
      {!activeAssessment.canViewStructure ? (
        // NOTE: Adjusted bottom margin here from `mb-8` to `mb-2`
        <div className="max-w-3xl mx-auto px-4 mt-8 mb-2 text-center">
          <div className="flex flex-col items-center justify-center p-8 sm:p-10 bg-white rounded-2xl border border-slate-200 shadow-sm">
            <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mb-4">
              <MdLockOutline size={28} className="text-slate-400" />
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">Structure Locked by Admin</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
              The syllabus structure for <strong>{activeAssessment.title}</strong> is currently hidden and cannot be viewed by schools.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* =====================================================================
              STEP 2 & 3: STREAM & COURSE FILTER BAR 
          ===================================================================== */}
          <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-5 sm:mt-6 text-left">
            <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
              
              <div className="flex flex-col lg:flex-row gap-5 lg:gap-6">
                
                {/* Stream Selector */}
                <div className="w-full lg:w-1/3 lg:border-r lg:border-slate-200 lg:pr-6">
                  <label className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    Step 2 • Select Stream
                  </label>
                  <div className="flex flex-wrap lg:flex-col gap-2">
                    {availableStreams.length === 0 ? (
                       <p className="text-sm text-rose-500 font-semibold bg-rose-50 p-2 rounded w-full">No streams assigned.</p>
                    ) : (
                      availableStreams.map((streamName) => {
                        const active = selectedStream === streamName;
                        return (
                          <button
                            key={streamName}
                            onClick={() => {
                              setSelectedStream(streamName);
                              setSelectedCourse("ALL");
                            }}
                            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all text-left flex-1 lg:flex-none ${
                              active
                                ? 'bg-blue-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {streamName}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Course Selector */}
                <div className="w-full lg:w-2/3">
                  <div className="flex flex-wrap items-center justify-between mb-2.5 gap-2">
                    <label className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Step 3 • Select Course ({coursesInStream.length} Assigned)
                    </label>
                    {selectedCourse !== "ALL" && (
                      <button onClick={() => setSelectedCourse("ALL")} className="text-[11px] sm:text-xs font-bold text-blue-600 hover:underline text-left bg-blue-50 px-2 py-1 rounded">
                        View All
                      </button>
                    )}
                  </div>

                  {coursesInStream.length === 0 ? (
                    <p className="text-sm text-slate-500 bg-slate-50 p-3 rounded border border-slate-100">No courses assigned to your school in this stream.</p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setSelectedCourse("ALL")}
                        className={`px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold transition-all border ${
                          selectedCourse === "ALL" ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        All Courses
                      </button>

                      {coursesInStream.map((item) => {
                        const active = selectedCourse === item.course;
                        return (
                          <button
                            key={item.code}
                            onClick={() => setSelectedCourse(item.course)}
                            className={`px-3.5 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-bold transition-all border ${
                              active ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
                            }`}
                          >
                            {item.course}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>

          {/* =====================================================================
              STEP 4: STRUCTURED SYLLABUS CARDS
          ===================================================================== */}
          {displayedSyllabuses.length > 0 && (
            // NOTE: Removed `mb-8` from this div to pull it flush with the bottom
            <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-5 sm:mt-6 text-left">
              
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-bold text-slate-700 mb-4 bg-slate-200/50 p-2 sm:px-3 rounded-lg inline-flex w-full sm:w-auto">
                <span className="text-slate-500">Showing:</span>
                <span className="text-blue-600">{selectedStream}</span>
                <span className="text-slate-400">/</span>
                <span className="bg-white px-2 py-0.5 rounded text-slate-900 border border-slate-300 shadow-sm whitespace-nowrap">
                  {selectedCourse === "ALL" ? `All ${displayedSyllabuses.length} Courses` : selectedCourse}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                {displayedSyllabuses.map((item) => {
                  const isDesign = item.discipline === 'Design';

                  return (
                    <div key={item.code} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between overflow-hidden">
                      
                      <div className="px-4 sm:px-5 py-3 sm:py-4 bg-slate-50/80 border-b border-slate-200 flex items-start sm:items-center justify-between gap-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-[9px] sm:text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
                            {item.group} • {item.code}
                          </span>
                          <span className="text-base sm:text-lg font-black text-slate-800">
                            {item.course}
                          </span>
                        </div>
                        <div className={`inline-flex items-center justify-center p-1.5 sm:p-2 rounded-lg border shrink-0 ${
                          isDesign ? 'bg-purple-50 text-purple-700 border-purple-200' : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}>
                          {isDesign ? <MdPalette size={18} /> : <MdOutlineDraw size={18} />}
                        </div>
                      </div>

                      <div className="p-4 sm:p-5 space-y-4 flex-1">
                        <div>
                          <h3 className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                            <MdMenuBook size={14} /> Topics to Cover
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {item.topics.map((topic, i) => (
                              <span key={i} className="px-2 py-1 rounded bg-slate-100 text-slate-700 text-[10px] sm:text-xs font-semibold border border-slate-200/60">
                                {topic}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-lg p-3">
                          <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1.5">
                            <MdAssignment size={13} /> Practical Exam Task
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-emerald-900 leading-snug">
                            {item.task}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 sm:px-5 py-2.5 sm:py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] sm:text-xs">
                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <MdOutlineAccessTime size={15} className="text-amber-600" />
                          <span className="font-extrabold text-slate-700">{item.time}</span>
                        </div>
                        <div className="flex items-center gap-1 sm:gap-1.5">
                          <MdOutlineGrade size={15} className="text-blue-600" />
                          <span className="font-extrabold text-blue-700">{item.marks} Marks</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}