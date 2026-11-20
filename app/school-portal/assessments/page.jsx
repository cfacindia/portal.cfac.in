"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { 
  MdOutlineAccessTime, MdOutlineGrade, MdMenuBook, 
  MdAssignment, MdPalette, MdOutlineDraw, MdEventAvailable,
  MdLockOutline, MdInfoOutline, MdHistory, MdPendingActions, MdDoneAll 
} from 'react-icons/md';

export default function SchoolAssessmentsViewer() {
  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  
  // Real Database Data
  const [assessmentsList, setAssessmentsList] = useState([]);
  const [authorizedStreams, setAuthorizedStreams] = useState([]);
  const [authorizedCourses, setAuthorizedCourses] = useState([]);
  
  // UI States
  const [selectedAssessmentId, setSelectedAssessmentId] = useState("");
  const [showAllAssessments, setShowAllAssessments] = useState(false);
  const [selectedStream, setSelectedStream] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("ALL");

  useEffect(() => {
    const fetchMasterData = async () => {
      const stored = localStorage.getItem('cfac_school_admin');
      if (!stored) {
         window.location.href = '/school-portal/login';
         return;
      }
      
      const parsedSchool = JSON.parse(stored);
      setSchool(parsedSchool);
      
      try {
        const [schoolRes, assRes] = await Promise.all([
           fetch(`http://localhost:5000/api/schools/code/${parsedSchool.code}`),
           fetch(`http://localhost:5000/api/assessments/school/${parsedSchool.code}`)
        ]);

        if (schoolRes.ok) {
           const liveSchool = await schoolRes.json();
           let aStreams = [];
           try { aStreams = typeof liveSchool.streams_offered === 'string' ? JSON.parse(liveSchool.streams_offered) : liveSchool.streams_offered; } catch(e){}
           let aCourses = [];
           try { aCourses = typeof liveSchool.courses_offered === 'string' ? JSON.parse(liveSchool.courses_offered) : liveSchool.courses_offered; } catch(e){}
           
           if (!Array.isArray(aStreams)) aStreams = [];
           if (!Array.isArray(aCourses)) aCourses = [];
           
           setAuthorizedStreams(aStreams);
           setAuthorizedCourses(aCourses);
        }

        if (assRes.ok) {
           const fetchedAssessments = await assRes.json();
           setAssessmentsList(fetchedAssessments);
           
           // Auto-select the first active assessment
           const firstActive = fetchedAssessments.find(a => a.status === 'Active');
           if (firstActive) setSelectedAssessmentId(firstActive.id);
           else if (fetchedAssessments.length > 0) setSelectedAssessmentId(fetchedAssessments[0].id);
        }
      } catch(e) {
         console.error("Failed to load assessments data", e);
      } finally {
         setLoading(false);
      }
    };

    fetchMasterData();
  }, []);

  const activeAssessment = useMemo(() => {
    return assessmentsList.find(a => a.id === selectedAssessmentId) || assessmentsList[0];
  }, [selectedAssessmentId, assessmentsList]);

  // Assessment Filtering Logic (Show Active Only vs All)
  const visibleAssessments = useMemo(() => {
    if (showAllAssessments) return assessmentsList;
    return assessmentsList.filter(a => a.status === 'Active' || a.id === selectedAssessmentId);
  }, [showAllAssessments, selectedAssessmentId, assessmentsList]);

  // SMART FILTER 1: Only show Streams that the school is actually authorized to teach
  const availableStreams = useMemo(() => {
    if (!activeAssessment || !activeAssessment.streams) return [];
    const streamsInAss = Object.keys(activeAssessment.streams);
    
    // If the school has no strict streams defined, show what's available. Otherwise, filter strictly.
    if (authorizedStreams.length === 0) return streamsInAss;
    return streamsInAss.filter(s => authorizedStreams.includes(s));
  }, [activeAssessment, authorizedStreams]);

  useEffect(() => {
    if (availableStreams.length > 0) {
      setSelectedStream(availableStreams[0]);
      setSelectedCourse("ALL");
    } else {
      setSelectedStream("");
    }
  }, [activeAssessment, availableStreams]);

  // SMART FILTER 2: Only show Courses that are explicitly assigned to this school
  const coursesInStream = useMemo(() => {
    if (!activeAssessment || !selectedStream || !activeAssessment.streams) return [];
    const allCourses = activeAssessment.streams[selectedStream] || [];
    
    if (authorizedCourses.length === 0) return allCourses;
    
    return allCourses.filter(item => {
       // Backend sends 'Primary-I'. The school's profile usually has 'Art & Craft - Primary-I'
       return authorizedCourses.some(ac => ac.includes(item.course));
    });
  }, [activeAssessment, selectedStream, authorizedCourses]);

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
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 font-semibold text-sm mt-3">Syncing Assessments...</p>
      </div>
    );
  }

  if (assessmentsList.length === 0) {
      return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
            <div className="w-16 h-16 bg-slate-200 rounded-full flex items-center justify-center mb-4 text-slate-400">
                <MdMenuBook size={30} />
            </div>
            <h2 className="text-xl font-bold text-slate-800">No Assessments Available</h2>
            <p className="text-slate-500 text-sm mt-2 max-w-md">There are currently no active internal assessments or syllabus structures assigned to your institution.</p>
        </div>
      );
  }

  return (
    // Edge-to-edge container (padding removed from y-axis)
    <div className="w-full min-h-screen bg-slate-50 text-slate-800">
      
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
                    </div>
                    
                    <h2 className={`text-base sm:text-lg font-extrabold leading-tight ${isSelected ? 'text-blue-950' : 'text-slate-900'}`}>
                      {assessment.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2">
                      {assessment.description || 'No description provided.'}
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
          {!showAllAssessments && assessmentsList.length > visibleAssessments.length && (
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
          STEP 2 & 3: STREAM & COURSE FILTER BAR 
      ===================================================================== */}
      {activeAssessment && (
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
                     <p className="text-sm text-rose-500 font-semibold bg-rose-50 p-2 rounded w-full">No streams assigned in this assessment.</p>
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
                  <p className="text-sm text-slate-500 bg-slate-50 p-3 rounded border border-slate-100">No courses from this stream are assigned to your school.</p>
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
      )}

      {/* =====================================================================
          STEP 4: STRUCTURED SYLLABUS CARDS
      ===================================================================== */}
      {displayedSyllabuses.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-5 sm:mt-6 pb-6 text-left">
          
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
                        {item.group || 'Class Module'} • {item.code}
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

      <style dangerouslySetInnerHTML={{__html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}} />
    </div>
  );
}