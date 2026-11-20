"use client";
import React, { useState, useEffect } from 'react';

export default function StudentExaminations() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [studentData, setStudentData] = useState(null);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          setStudentData(parsed);
          fetchMyResults(parsed.registration_no);
      } else {
          setLoading(false);
      }
  }, []);

  const fetchMyResults = async (regNo) => {
      try {
          const res = await fetch(`http://localhost:5000/api/student/results/${encodeURIComponent(regNo)}`);
          if (res.ok) setResults(await res.json());
      } catch (err) {
          console.error("Failed to load results", err);
      } finally {
          setLoading(false);
      }
  };

  // Dynamic Motivational Engine
  const getMotivationalMessage = (result) => {
      if (!result.isComplete) {
          return {
              icon: "⏳",
              color: "bg-blue-50 border-blue-200 text-blue-800",
              title: "Exams In Progress!",
              text: "You have completed some papers, but others are still upcoming. Keep your focus sharp, practice your art, and prepare well for the remaining subjects!"
          };
      } else if (result.result_status === 'Fail') {
          return {
              icon: "💪",
              color: "bg-red-50 border-red-200 text-red-800",
              title: "Keep Your Head Up!",
              text: "Every great artist encounters setbacks. Use this as a stepping stone, keep practicing your craft, and you will surely shine in your next attempt!"
          };
      } else if (result.division.toLowerCase().includes('distinction')) {
          return {
              icon: "🏆",
              color: "bg-amber-50 border-amber-200 text-amber-800",
              title: "Outstanding Masterpiece!",
              text: "Your dedication to your art is truly inspiring! You have achieved top-tier excellence. Keep up the phenomenal work and never stop creating."
          };
      } else if (result.division.toLowerCase().includes('1st') || result.division.toLowerCase().includes('first')) {
          return {
              icon: "🌟",
              color: "bg-emerald-50 border-emerald-200 text-emerald-800",
              title: "Brilliant Effort!",
              text: "You have secured a fantastic grade! Keep nurturing your talent, exploring new techniques, and pushing your creative boundaries."
          };
      } else {
          return {
              icon: "👍",
              color: "bg-indigo-50 border-indigo-200 text-indigo-800",
              title: "Good Work!",
              text: "You have successfully cleared this stage. Continue to practice, refine your skills, and you will reach even greater heights!"
          };
      }
  };

  if (loading) return <div className="flex justify-center items-center py-32 text-blue-600 font-bold animate-pulse text-lg">Fetching Academic Records...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12 font-sans">
      
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="relative z-10">
              <h2 className="text-3xl font-black tracking-tight">Academic Results</h2>
              <p className="text-blue-200 mt-2 font-medium text-lg">Track your creative progress and subject grades.</p>
          </div>
      </div>

      {results.length === 0 ? (
          <div className="bg-white rounded-3xl p-16 text-center border border-gray-100 shadow-sm">
              <div className="text-6xl mb-4 opacity-50">🎨</div>
              <h3 className="text-2xl font-bold text-gray-800">No results published yet</h3>
              <p className="text-gray-500 mt-2">When the administration publishes your exam grades, they will securely appear here.</p>
          </div>
      ) : (
          <div className="space-y-8">
              {results.map((result, idx) => {
                  const motivation = getMotivationalMessage(result);

                  return (
                      <div key={idx} className="bg-white rounded-3xl shadow-md border border-gray-100 overflow-hidden">
                          
                          {/* Session Header */}
                          <div className="bg-slate-50 p-6 border-b border-slate-100 flex justify-between items-center">
                              <div>
                                  <h3 className="text-xl font-black text-slate-800">Session {result.session}</h3>
                                  <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-1 flex items-center gap-2">
                                      Final Result: 
                                      <span className={`px-2 py-0.5 rounded text-[10px] ${result.isComplete ? (result.result_status === 'Pass' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700') : 'bg-blue-100 text-blue-700'}`}>
                                          {result.result_status}
                                      </span>
                                  </p>
                              </div>
                              <div className={`px-4 py-2 rounded-xl border shadow-sm text-center ${result.isComplete ? 'bg-white border-slate-200' : 'bg-slate-100 border-slate-200 opacity-60'}`}>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Division</p>
                                  <p className="font-black text-slate-800 text-sm">{result.division}</p>
                              </div>
                          </div>

                          {/* Motivational Banner */}
                          <div className={`p-5 mx-6 mt-6 rounded-2xl border flex items-start gap-4 ${motivation.color}`}>
                              <div className="text-3xl">{motivation.icon}</div>
                              <div>
                                  <h4 className="font-black text-lg">{motivation.title}</h4>
                                  <p className="font-medium mt-1 leading-snug opacity-90">{motivation.text}</p>
                              </div>
                          </div>

                          {/* Grades Table */}
                          <div className="p-6">
                              <div className="flex justify-between items-end mb-4">
                                  <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Subject Grades</h4>
                                  {!result.isComplete && <span className="text-[10px] font-bold text-blue-500 bg-blue-50 px-2 py-1 rounded animate-pulse">Update Pending</span>}
                              </div>
                              
                              <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
                                  {result.subjects.length === 0 ? (
                                      <p className="p-6 text-center text-slate-400 font-bold">No subjects mapped for this result.</p>
                                  ) : (
                                      <div className="divide-y divide-gray-100">
                                          {result.subjects.map((sub, i) => (
                                              <div key={i} className="flex justify-between items-center p-4 hover:bg-slate-50 transition-colors">
                                                  <span className="font-bold text-slate-700 text-sm md:text-base">{sub.subject_name}</span>
                                                  
                                                  {/* Dynamic Status Badge */}
                                                  {sub.status === 'Upcoming' ? (
                                                      <span className="px-4 py-1.5 rounded-xl font-bold text-xs shadow-sm border bg-slate-50 text-slate-400 border-slate-200 flex items-center gap-1.5">
                                                          <span className="w-1.5 h-1.5 bg-slate-300 rounded-full"></span> Upcoming
                                                      </span>
                                                  ) : (
                                                      <span className={`px-4 py-1.5 rounded-xl font-black text-sm shadow-sm border
                                                          ${sub.grade.includes('A') ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 
                                                            sub.grade.includes('B') ? 'bg-indigo-50 text-indigo-700 border-indigo-100' :
                                                            sub.grade.includes('C') || sub.grade.includes('D') ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                                            'bg-red-50 text-red-700 border-red-100'}`}>
                                                          {sub.grade}
                                                      </span>
                                                  )}
                                              </div>
                                          ))}
                                      </div>
                                  )}
                              </div>
                          </div>

                      </div>
                  );
              })}
          </div>
      )}
    </div>
  );
}