"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

export default function MyProfile() {
  const { t } = useTranslation();
  const [studentData, setStudentData] = useState(null);
  const [timelineData, setTimelineData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // NEW STATES: Photo Upload Engine
  const fileInputRef = useRef(null);
  const [pendingPhoto, setPendingPhoto] = useState(null);
  const [showPhotoDisclaimer, setShowPhotoDisclaimer] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    setMounted(true);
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
        
        // Attach the LIVE features config directly from the database
        if (me) {
            try {
                // Fetch live school data to bypass stale localStorage
                const schoolRes = await fetch('http://localhost:5000/api/schools');
                const allSchools = await schoolRes.json();
                const mySchool = allSchools.find(sch => sch.code === me.school_code || sch.name === me.school_name);
                
                if (mySchool && mySchool.features_config) {
                    const liveConfig = typeof mySchool.features_config === 'string' ? JSON.parse(mySchool.features_config) : mySchool.features_config;
                    me.features_config = liveConfig;
                    
                    // Silently update localStorage so the entire student portal stays instantly synced
                    parsedStored.features_config = liveConfig;
                    localStorage.setItem('cfac_student', JSON.stringify(parsedStored));
                } else {
                    me.features_config = parsedStored.features_config || {};
                }
            } catch (err) {
                console.error("Failed to fetch live config", err);
                me.features_config = parsedStored.features_config || {};
            }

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

  // BACKGROUND SCROLL LOCKER
  useEffect(() => {
      if (showPhotoDisclaimer) {
          document.body.style.overflow = 'hidden';
      } else {
          document.body.style.overflow = '';
      }
      return () => { document.body.style.overflow = ''; };
  }, [showPhotoDisclaimer]);

  // =======================================================================
  // 📸 IN-BUILT IMAGE COMPRESSOR & UPLOAD LOGIC
  // =======================================================================
  const handleFileSelect = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
          alert(t('invalid_image_alert'));
          return;
      }
      setPendingPhoto(file);
      setShowPhotoDisclaimer(true); 
      if (fileInputRef.current) fileInputRef.current.value = ''; 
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
                  const MAX_WIDTH = 800; // Perfect size for a profile pic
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
                  }, 'image/jpeg', 0.8); // 80% Quality
              };
          };
      });
  };

  const executePhotoUpload = async () => {
      if (!pendingPhoto || !studentData) return;
      
      setIsUploading(true);
      try {
          // 1. Compress the image client-side
          const compressedFile = await compressImage(pendingPhoto);
          
          // 2. Package it safely
          const formData = new FormData();
          formData.append('photo', compressedFile);

          // NOTE: If testing on 192.168.x.x, your LIVE cfac.in server MUST have the updated app.js installed!
          const response = await fetch(`http://localhost:5000/api/students/${studentData.id}/photo`, {
              method: 'PUT',
              body: formData
          });

          if (response.ok) {
              const data = await response.json();
              
              // 4. Update the UI instantly
              setStudentData(prev => ({ ...prev, photo_url: data.photo_url }));
              
              // 5. Update local storage so the new photo persists across the app
              const stored = localStorage.getItem('cfac_student');
              if (stored) {
                  const parsedStored = JSON.parse(stored);
                  parsedStored.photo_url = data.photo_url;
                  localStorage.setItem('cfac_student', JSON.stringify(parsedStored));
              }
              
              setShowPhotoDisclaimer(false);
              setPendingPhoto(null);
          } else {
              alert(t('upload_failed_alert'));
          }
      } catch (error) {
          console.error("Upload error:", error);
          alert(t('network_error_alert'));
      } finally {
          setIsUploading(false);
      }
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-bold animate-pulse">{t('loading_profile_data')}</div>;
  if (!studentData) return <div className="text-center text-red-500 font-bold p-8 bg-red-50 rounded-xl">{t('profile_not_found')}</div>;

  const photoUrl = studentData.photo_url 
    ? `http://localhost:5000/api${studentData.photo_url}?t=${new Date().getTime()}` // The ?t= prevents browser caching of the old image
    : 'https://via.placeholder.com/150?text=No+Photo';

  const isTimelineEnabled = studentData.features_config?.student_registry?.student_timeline !== false;
  const isPhotoUpdateEnabled = studentData.features_config?.student_registry?.update_photo !== false;

  const getTimelineIcon = (category) => {
      switch(category) {
          case 'Warning': return <span className="text-red-500 bg-red-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">🔴</span>;
          case 'Appreciation': return <span className="text-emerald-500 bg-emerald-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">⭐</span>;
          case 'Fee Reminder': return <span className="text-orange-500 bg-orange-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">💰</span>;
          default: return <span className="text-blue-500 bg-blue-100 p-2 sm:p-2.5 rounded-full text-base sm:text-xl shadow-sm border border-white">📘</span>;
      }
  };

  // =======================================================================
  // 🚨 APP-LIKE PORTAL DISCLAIMER MODAL 🚨
  // =======================================================================
  const renderDisclaimerModal = () => {
      if (!showPhotoDisclaimer) return null;
      return (
          <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm" style={{ touchAction: 'none' }}>
              <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full overflow-hidden border border-slate-200 flex flex-col max-h-[90vh] animate-pop-in">
                  <div className="bg-blue-600 p-6 text-center shrink-0">
                      <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2 border-2 border-white/50">
                          <span className="text-2xl">📸</span>
                      </div>
                      <h3 className="text-lg font-black text-white tracking-tight">{t('official_photo_update_title')}</h3>
                  </div>
                  <div className="p-6 md:p-8 overflow-y-auto">
                      <p className="text-slate-600 font-medium text-sm leading-relaxed mb-5">
                          {t('photo_disclaimer_intro')} <strong className="text-slate-900">{t('official_digital_identity')}</strong>{t('photo_disclaimer_outro')}
                      </p>
                      <ul className="text-sm text-slate-700 font-medium space-y-2 mb-6 ml-1">
                          <li className="flex items-center gap-2">✅ {t('official_admit_cards_item')}</li>
                          <li className="flex items-center gap-2">✅ {t('marksheets_certificates_item')}</li>
                          <li className="flex items-center gap-2">✅ {t('id_verifications_item')}</li>
                      </ul>
                      <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-xs font-bold text-amber-800 mb-8 leading-relaxed">
                          ⚠️ <span className="underline">{t('requirement_label')}</span> {t('photo_requirement_desc')}
                      </div>
                      
                      <div className="flex gap-3 mt-auto pt-2">
                          <button 
                              onClick={() => { setShowPhotoDisclaimer(false); setPendingPhoto(null); }}
                              disabled={isUploading}
                              className="flex-[0.8] bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3.5 rounded-xl transition-colors text-sm disabled:opacity-50"
                          >
                              {t('cancel_btn')}
                          </button>
                          <button 
                              onClick={executePhotoUpload}
                              disabled={isUploading}
                              className="flex-[1.2] bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-xl shadow-md transition-colors text-[13px] flex justify-center items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                          >
                              {isUploading ? (
                                  <><span className="animate-spin text-lg">⏳</span> {t('processing_btn')}</>
                              ) : (
                                  <>{t('understand_upload_btn')}</>
                              )}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  };

  return (
    <>
      <style jsx global>{`
        @keyframes fadeInBg {
            0% { opacity: 0; }
            100% { opacity: 1; }
        }
        .animate-fade-in-bg {
            animation: fadeInBg 0.3s ease-out forwards;
        }

        /* NEW: Smooth App-like Pop-in animation for the modal */
        @keyframes popIn {
            0% { transform: scale(0.95) translateY(20px); opacity: 0; }
            100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        .animate-pop-in {
            animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* RENDER THE PORTAL OVERLAY SAFELY OUTSIDE THE DOM HIERARCHY */}
      {mounted && createPortal(renderDisclaimerModal(), document.body)}

      <div className="space-y-6 animate-fade-in font-sans relative">

        {/* PAGE HEADER */}
        <div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span className="text-3xl"></span>{t('student_profile_title')}
            </h2>
            <p className="text-sm font-medium text-slate-500 mt-1">{t('student_profile_desc')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* LEFT COLUMN: DIGITAL ID CARD */}
            <div className="lg:col-span-1">
                <div className="bg-white rounded-3xl shadow-lg overflow-hidden border border-slate-200 relative transition-all duration-300 hover:shadow-xl">
                    
                    <div className="h-32 bg-gradient-to-r from-blue-700 to-blue-900 relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
                    </div>

                    {/* THE NEW WHATSAPP-STYLE CAMERA UPLOADER */}
                    <div className="absolute top-12 left-1/2 transform -translate-x-1/2">
                        <div className="relative group">
                            <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl overflow-hidden bg-white">
                                <img src={photoUrl} alt={studentData.name} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                            </div>
                            {/* NEW: Wrapped Camera UI mapped to admin toggle */}
                            {isPhotoUpdateEnabled && (
                                <>
                                    {/* Camera Button */}
                                    <button 
                                        onClick={() => fileInputRef.current.click()}
                                        className="absolute bottom-0 right-0 bg-blue-600 hover:bg-blue-700 text-white w-9 h-9 flex items-center justify-center rounded-full shadow-lg border-2 border-white transition-transform hover:scale-110 active:scale-95 z-10 cursor-pointer"
                                        title={t('update_official_photo_title')}
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"></path>
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"></path>
                                        </svg>
                                    </button>
                                    
                                    {/* Hidden Input */}
                                    <input 
                                        type="file" 
                                        ref={fileInputRef} 
                                        onChange={handleFileSelect} 
                                        className="hidden" 
                                        accept="image/*" 
                                    />
                                </>
                            )}
                        </div>
                    </div>

                    <div className="pt-16 pb-8 px-6 text-center">
                        <h3 className="text-xl font-black text-slate-900 mt-2">{studentData.name}</h3>
                        <p className="text-sm font-bold text-blue-600 font-mono mb-4">{studentData.registration_no}</p>
                        
                        { (studentData.enrollment_status === 'Graduated' || studentData.class_grade === 'Graduated') ? (
                            <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest shadow-md border border-amber-400 mb-6">
                                🎓 CFAC Certified Graduate
                            </span>
                        ) : (
                            <span className="inline-block bg-emerald-100 text-emerald-700 text-[10px] font-black px-4 py-1.5 rounded-full uppercase tracking-widest border border-emerald-200 mb-6 shadow-sm">
                                {t('active_student_badge')}
                            </span>
                        )}

                        <div className="bg-slate-50 rounded-2xl p-5 text-left space-y-4 border border-slate-100 shadow-inner">
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t('course_label')}</p>
                                <p className="text-sm font-black text-slate-800">{studentData.class_grade}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t('stream_label')}</p>
                                <p className="text-sm font-black text-slate-800">{studentData.stream}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{t('institution_label')}</p>
                                <p className="text-sm font-black text-slate-800">{studentData.school_name || studentData.school_code}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-slate-50 p-4 border-t border-slate-200 flex items-center justify-between text-xs">
                        <img src="/logo 2.png" alt="CFAC" className="h-8 object-contain" />
                        <span className="font-mono font-black text-slate-500 bg-white px-3 py-1 rounded-lg shadow-sm border border-slate-200">{t('session_label')} {new Date().getFullYear()}</span>
                    </div>
                </div>
            </div>

            {/* RIGHT COLUMN: DETAILED INFO & TIMELINE */}
            <div className="lg:col-span-2 space-y-6">
                
                {/* Contact Details Card */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-4 mb-5 flex items-center gap-3">
                        <span className="text-xl">📞</span> {t('contact_information_title')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('email_address_label')}</p>
                            <p className="text-sm font-bold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">{studentData.email || t('not_available')}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('phone_number_label')}</p>
                            <p className="text-sm font-bold text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-100">+91 {studentData.contact_phone}</p>
                        </div>
                        <div className="sm:col-span-2">
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('residential_address_label')}</p>
                            <p className="text-sm font-medium text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">{studentData.address || t('address_not_provided')}</p>
                        </div>
                    </div>
                </div>

                {/* Personal Details Card */}
                <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-8">
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-4 mb-5 flex items-center gap-3">
                        <span className="text-xl">📋</span> {t('personal_details_title')}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('dob_label')}</p>
                            <p className="text-sm font-bold text-slate-800">{studentData.dob ? new Date(studentData.dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : t('not_available')}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('gender_label')}</p>
                            <p className="text-sm font-bold text-slate-800">{studentData.gender || t('not_available')}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('father_name_label')}</p>
                            <p className="text-sm font-bold text-slate-800">{studentData.father_name || t('not_available')}</p>
                        </div>
                        <div>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1">{t('mother_name_label')}</p>
                            <p className="text-sm font-bold text-slate-800">{studentData.mother_name || t('not_available')}</p>
                        </div>
                    </div>
                </div>

                {/* THE STUDENT TIMELINE */}
                {isTimelineEnabled && timelineData.length > 0 && (
                    <div className="bg-white rounded-3xl shadow-sm border border-blue-100 p-6 sm:p-8 overflow-hidden relative">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500"></div>
                        
                        <h4 className="text-sm font-black text-blue-900 uppercase tracking-widest border-b border-slate-100 pb-4 mb-6 flex items-center gap-3">
                            <span className="text-xl">📬</span> {t('official_remarks_timeline_title')}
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
                                                    <span className="text-sm">📎</span> {t('download_attachment_btn')}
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
                        <p className="font-bold text-amber-900 mb-1">{t('records_modification_title')}</p>
                        <p className="font-medium text-amber-700">{t('records_modification_desc')}</p>
                    </div>
                </div>

            </div>

        </div>
      </div>
    </>
  );
}