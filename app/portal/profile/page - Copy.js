"use client";
import React, { useState, useEffect } from 'react';

export default function MyProfile() {
  const [studentData, setStudentData] = useState(null);
  const [timelineData, setTimelineData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const stored = localStorage.getItem('cfac_student');
        if (!stored) return;
        const parsedStored = JSON.parse(stored);
        const { registration_no } = parsedStored;

        // Fetch Profile
        const res = await fetch('http://localhost:5000/api/students');
        const allStudents = await res.json();
        const me = allStudents.find(s => s.registration_no === registration_no);
        
        // Attach the live features config from localStorage
        if (me) {
            me.features_config = parsedStored.features_config || {};
            setStudentData(me);

            // Fetch Timeline if enabled
            if (me.features_config?.student_registry?.student_timeline !== false) {
                const timeRes = await fetch(`http://localhost:5000/api/student/timeline/${registration_no}`);
                if (timeRes.ok) setTimelineData(await timeRes.json());
            }
        }
      } catch (error) {
        console.error("Failed to fetch profile");
      } finally {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, []);

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-bold animate-pulse">Loading Profile Data...</div>;
  if (!studentData) return <div className="text-center text-red-500 font-bold p-8 bg-red-50 rounded-xl">Profile not found. Please contact administration.</div>;

  const photoUrl = studentData.photo_url 
    ? `http://localhost:5000/api${studentData.photo_url}` 
    : 'https://via.placeholder.com/150?text=No+Photo';

  const isTimelineEnabled = studentData.features_config?.student_registry?.student_timeline !== false;

  const getTimelineIcon = (category) => {
      switch(category) {
          case 'Warning': return <span className="text-red-500 bg-red-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">🔴</span>;
          case 'Appreciation': return <span className="text-emerald-500 bg-emerald-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">⭐</span>;
          case 'Fee Reminder': return <span className="text-orange-500 bg-orange-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">💰</span>;
          default: return <span className="text-blue-500 bg-blue-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">📘</span>;
      }
  };

  return (
    <div className="space-y-6 animate-fade-in font-sans">
      
      {/* PAGE HEADER */}
      <div>
        <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <span className="text-3xl"></span>Student Profile
        </h2>
        <p className="text-sm font-medium text-slate-500 mt-1">Your official CFAC digital identity and personal records.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: DIGITAL ID CARD */}
        <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-slate-200 relative group transition-all duration-300 hover:shadow-xl">
                
                <div className="h-32 bg-gradient-to-r from-blue-700 to-blue-900 relative">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
                </div>

                <div className="absolute top-12 left-1/2 transform -translate-x-1/2">
                    <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white">
                        <img src={photoUrl} alt={studentData.name} className="w-full h-full object-cover" />
                    </div>
                </div>

                <div className="pt-16 pb-8 px-6 text-center">
                    <h3 className="text-xl font-black text-slate-900 mt-2">{studentData.name}</h3>
                    <p className="text-sm font-bold text-blue-600 font-mono mb-4">{studentData.registration_no}</p>
                    
                    <span className="inline-block bg-emerald-100 text-emerald-700 text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest border border-emerald-200 mb-6 shadow-sm">
                        Active Student
                    </span>

                    <div className="bg-slate-50 rounded-2xl p-5 text-left space-y-4 border border-slate-100 shadow-inner">
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Course</p>
                            <p className="text-sm font-black text-slate-800">{studentData.class_grade}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Stream</p>
                            <p className="text-sm font-black text-slate-800">{studentData.stream}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Institution</p>
                            <p className="text-sm font-black text-slate-800">{studentData.school_name || studentData.school_code}</p>
                        </div>
                    </div>
                </div>

                <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between text-xs">
                    {/* FIXED: Removed opacity and grayscale to make logo crisp and clear */}
                    <img src="/logo 2.png" alt="CFAC" className="h-8 object-contain" />
                    {/* FIXED: Updated text to Session */}
                    <span className="font-mono font-black text-slate-500 bg-white px-3 py-1 rounded-lg shadow-sm border border-slate-200">Session: 2026-27</span>
                </div>
            </div>
        </div>

        {/* RIGHT COLUMN: DETAILED INFO & TIMELINE */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Contact Details Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-4 mb-5 flex items-center gap-3">
                    <span className="text-xl">📞</span> Contact Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Email Address</p>
                        <p className="text-sm font-bold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">{studentData.email || 'N/A'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Phone Number</p>
                        <p className="text-sm font-bold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">+91 {studentData.contact_phone}</p>
                    </div>
                    <div className="sm:col-span-2">
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Residential Address</p>
                        <p className="text-sm font-medium text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">{studentData.address || 'Address not provided'}</p>
                    </div>
                </div>
            </div>

            {/* Personal Details Card */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-4 mb-5 flex items-center gap-3">
                    <span className="text-xl">📋</span> Personal Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Date of Birth</p>
                        <p className="text-sm font-bold text-slate-800">{studentData.dob ? new Date(studentData.dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Gender</p>
                        <p className="text-sm font-bold text-slate-800">{studentData.gender || 'N/A'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Father's Name</p>
                        <p className="text-sm font-bold text-slate-800">{studentData.father_name || 'N/A'}</p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">Mother's Name</p>
                        <p className="text-sm font-bold text-slate-800">{studentData.mother_name || 'N/A'}</p>
                    </div>
                </div>
            </div>

            {/* THE STUDENT TIMELINE */}
            {isTimelineEnabled && timelineData.length > 0 && (
                <div className="bg-white rounded-3xl shadow-sm border border-blue-100 p-6 sm:p-8 overflow-hidden relative">
                    <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
                    
                    <h4 className="text-sm font-black text-blue-900 uppercase tracking-widest border-b border-slate-100 pb-4 mb-6 flex items-center gap-3">
                        <span className="text-xl">📬</span> Official Remarks & Timeline
                    </h4>
                    
                    <div className="space-y-6">
                        {timelineData.map((entry, index) => (
                            <div key={entry.id} className="relative pl-10 sm:pl-14 group">
                                {/* Vertical Line */}
                                {index !== timelineData.length - 1 && (
                                    <div className="absolute left-[18px] sm:left-[22px] top-8 bottom-[-24px] w-0.5 bg-slate-200"></div>
                                )}
                                
                                {/* Icon Badge */}
                                <div className="absolute left-0 top-0 z-10">
                                    {getTimelineIcon(entry.category)}
                                </div>
                                
                                {/* Content Card */}
                                <div className={`bg-slate-50 border ${entry.category==='Warning'?'border-red-100':entry.category==='Appreciation'?'border-emerald-100':entry.category==='Fee Reminder'?'border-orange-100':'border-slate-200'} p-4 sm:p-5 rounded-2xl shadow-sm hover:shadow-md transition-shadow`}>
                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 sm:gap-4 mb-3">
                                        <h5 className="font-black text-slate-900 text-base">{entry.title}</h5>
                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest shrink-0 bg-white px-2 py-1 rounded shadow-sm border border-slate-100 w-max">
                                            {new Date(entry.created_at).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                        </span>
                                    </div>
                                    <p className="text-slate-700 text-sm font-medium leading-relaxed bg-white p-4 rounded-xl border border-slate-100">{entry.message}</p>
                                    
                                    {entry.attachment_url && (
                                        <div className="mt-4">
                                            <a href={`http://localhost:5000/api${entry.attachment_url}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 border border-blue-100 px-4 py-2 rounded-xl hover:bg-blue-600 hover:text-white transition-colors shadow-sm active:scale-95">
                                                <span className="text-sm">📎</span> Download Attachment
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Alert Message */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex gap-4 text-amber-800 text-sm shadow-sm items-start">
                <span className="text-2xl mt-0.5">⚠️</span>
                <div>
                    <p className="font-bold text-amber-900 mb-1">Records Modification</p>
                    <p className="font-medium text-amber-700">If any of the information above is incorrect, please contact your school administration immediately to request an official update to your records.</p>
                </div>
            </div>

        </div>

      </div>
    </div>
  );
}