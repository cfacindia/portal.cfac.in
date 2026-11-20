"use client";
import React, { useState, useEffect } from 'react';
import { requestForToken, onMessage, getMessaging } from '../../../firebase';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { useTranslation } from 'react-i18next';

export default function StudentDashboardHome() {
  const { t } = useTranslation();
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [features, setFeatures] = useState({}); // Added Features State
  const [invoices, setInvoices] = useState([]);
  const [notices, setNotices] = useState([]);
  const [currentLesson, setCurrentLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liveAlert, setLiveAlert] = useState(null);

  const getCurrentWeek = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    return Math.floor((now - start) / (1000 * 60 * 60 * 24 * 7)) + 1;
  };
  const currentWeek = getCurrentWeek();

  useEffect(() => {
      const setupForegroundListener = async () => {
          const messaging = await getMessaging();
          if (messaging) {
              onMessage(messaging, (payload) => {
                  console.log('Live message received: ', payload);
                  
                  // 1. PLAY THE NOTIFICATION SOUND 🎵
                  try {
                      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3'); 
                      audio.play().catch(e => console.log('Audio blocked by browser settings'));
                  } catch (err) {}

                  // 2. SAVE TO NOTIFICATION HISTORY 📥
                  const newPush = {
                      id: 'push_' + Date.now(),
                      type: 'info',
                      title: payload.notification.title,
                      message: payload.notification.body,
                      icon: '📬',
                      link: payload.data?.url || '/portal/dashboard',
                      color: 'bg-blue-50 text-blue-600 border-blue-100'
                  };
                  
                  const savedPushes = JSON.parse(localStorage.getItem('cfac_pushes') || '[]');
                  localStorage.setItem('cfac_pushes', JSON.stringify([newPush, ...savedPushes].slice(0, 15)));
                  
                  // Update the bell icon badge
                  window.dispatchEvent(new Event('cfac_push_received'));

                  // 3. SHOW THE TOAST (If tab is active) 👀
                  if (!document.hidden) {
                      setLiveAlert({
                          title: payload.notification.title,
                          body: payload.notification.body
                      });
                      setTimeout(() => setLiveAlert(null), 6000);
                  }
              });
          }
      };
      setupForegroundListener();
  }, []);
  
  useEffect(() => {
      const enableNotifications = async () => {
          if (!student || !student.id) return;

          try {
              // ==========================================
              // SMART SWITCH: NATIVE ANDROID APP
              // ==========================================
              if (Capacitor.isNativePlatform()) {
                  let permStatus = await PushNotifications.requestPermissions();
                  
                  if (permStatus.receive === 'granted') {
                      await PushNotifications.register();
                      
                      // 1. Get Native Android Token
                      PushNotifications.addListener('registration', (token) => {
                          fetch('http://localhost:5000/api/student/save-fcm-token', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                  student_id: student.id,
                                  school_code: student.school_code,
                                  fcm_token: token.value 
                              })
                          }).catch(e => console.error("Native token save failed", e));
                      });

                      // 2. Catch Live Alerts when app is open
                      PushNotifications.addListener('pushNotificationReceived', (notification) => {
                          setLiveAlert({
                              title: notification.title,
                              body: notification.body
                          });
                          setTimeout(() => setLiveAlert(null), 6000);
                      });
                  }
              } 
              // ==========================================
              // SMART SWITCH: WEB BROWSER
              // ==========================================
              else if ('Notification' in window) {
                  const permission = await Notification.requestPermission();
                  if (permission === 'granted') {
                      const token = await requestForToken();
                      if (token) {
                          fetch('http://localhost:5000/api/student/save-fcm-token', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                  student_id: student.id,
                                  school_code: student.school_code,
                                  fcm_token: token
                              })
                          }).catch(e => console.error("Silent token save failed", e));
                      }
                  }
              }
          } catch (error) {
              console.error("Push Notification Setup Failed:", error);
          }
      };

      if (student) {
          const timer = setTimeout(enableNotifications, 3000);
          return () => clearTimeout(timer);
      }
  }, [student]);
  
  useEffect(() => {
    const stored = localStorage.getItem('cfac_student');
    if (!stored) {
      window.location.href = '/portal/login';
      return;
    }
    const parsed = JSON.parse(stored);
    setStudent(parsed);
    
    // Set features instantly from local storage (synced by layout.js)
    if (parsed.features_config) {
        setFeatures(parsed.features_config);
    }

    // Custom listener to update instantly if layout.js fetches new data
    const handleFeaturesUpdate = () => {
        const freshData = JSON.parse(localStorage.getItem('cfac_student') || '{}');
        if (freshData.features_config) setFeatures(freshData.features_config);
    };
    window.addEventListener('cfac_features_updated', handleFeaturesUpdate);

    fetch('http://localhost:5000/api/students')
        .then(res => res.json())
        .then(allStudents => {
            const me = allStudents.find(s => s.registration_no === parsed.registration_no);
            if (me) setStudent(me);
        })
        .catch(() => {});

    // Fetch School Name & Double Check Features
    fetch(`http://localhost:5000/api/schools/code/${parsed.school_code}`)
        .then(res => res.json())
        .then(data => {
            setSchool(data);
            try {
                let liveFeatures = typeof data.features_config === 'string' ? JSON.parse(data.features_config) : (data.features_config || {});
                setFeatures(liveFeatures);
            } catch(e){}
        })
        .catch(() => {});

    fetch(`http://localhost:5000/api/invoices/${parsed.registration_no}`)
      .then(res => res.json())
      .then(data => setInvoices(data))
      .catch(() => {});

    fetch(`http://localhost:5000/api/notices/school/${parsed.school_code}?audience=Students`)
      .then(res => res.json())
      .then(data => setNotices(data.slice(0, 3)))
      .catch(() => {});

    fetch('http://localhost:5000/api/lesson-plans')
      .then(res => res.json())
      .then(data => {
          const myLesson = data.find(l => l.course_name === parsed.class_grade && parseInt(l.week_number) === currentWeek);
          setCurrentLesson(myLesson);
          setLoading(false);
      })
      .catch(() => setLoading(false));
      
      return () => window.removeEventListener('cfac_features_updated', handleFeaturesUpdate);
  }, [currentWeek]);

  if (loading || !student) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-blue-600">
        <div className="w-14 h-14 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4 shadow-sm"></div>
        <p className="font-black tracking-widest uppercase text-sm animate-pulse">{t('syncing_campus_hub')}</p>
      </div>
    );
  }

  // --- SMART FEE CALCULATION FIX ---
  const now = new Date();
  const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const pendingInvoices = invoices.filter(inv => {
      if (inv.status !== 'Pending') return false;
      if (!inv.due_date) return true; 
      const dueDate = new Date(inv.due_date);
      return dueDate <= endOfCurrentMonth; // Only reminds them of fees due up to this month!
  });

  const totalPendingAmount = pendingInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
  const firstName = student.name ? student.name.split(' ')[0] : t('student_default_name');

  // Helper to check if a feature is enabled
  const isEnabled = (key) => features[key]?.enabled !== false;

  return (
    <div className="space-y-6 md:space-y-8 animate-fade-in font-sans">
    
    {/* --- LIVE IN-APP NOTIFICATION TOAST --- */}
      {liveAlert && (
          <div className="fixed top-6 right-6 z-[9999] bg-white border-l-4 border-blue-600 rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.2)] p-4 max-w-sm animate-fade-in flex gap-4 items-start">
              <div className="bg-blue-50 p-2 rounded-xl text-2xl">🔔</div>
              <div className="flex-1 pr-2">
                  <h4 className="font-black text-slate-800 text-sm">{liveAlert.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 font-bold leading-relaxed">{liveAlert.body}</p>
              </div>
              <button onClick={() => setLiveAlert(null)} className="text-slate-400 hover:text-slate-700 font-bold">✕</button>
          </div>
      )}
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes wave {
          0% { transform: rotate(0.0deg) } 10% { transform: rotate(14.0deg) } 20% { transform: rotate(-8.0deg) }
          30% { transform: rotate(14.0deg) } 40% { transform: rotate(-4.0deg) } 50% { transform: rotate(10.0deg) }
          60% { transform: rotate(0.0deg) } 100% { transform: rotate(0.0deg) }
        }
        .waving-hand { display: inline-block; animation: wave 2.5s infinite; transform-origin: 70% 70%; }
      `}} />

      {/* WELCOME BANNER */}
      <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-blue-800 p-8 md:p-10 rounded-[2rem] shadow-xl relative overflow-hidden transition-transform duration-500 hover:scale-[1.01]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/4 pointer-events-none"></div>
        <div className="absolute bottom-0 left-10 w-32 h-32 bg-white opacity-10 rounded-full transform translate-y-1/2 pointer-events-none blur-2xl"></div>
        
        <div className="relative z-10">
            <p className="text-blue-200 font-black uppercase tracking-widest text-xs mb-2 flex items-center gap-2">
                <span>🎓</span> {t('welcome_digital_campus')}
            </p>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight text-white">
                {t('hello')}, {firstName}! <span className="waving-hand">👋</span>
            </h1>
            
            <div className="mt-6 flex flex-wrap gap-3">
                <span className="bg-white/10 backdrop-blur-md border border-white/20 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm text-white">
                    <span className="opacity-70">🏫</span> {school?.name || student.school_code}
                </span>
                <span className="bg-indigo-900/50 backdrop-blur-md border border-indigo-400/30 px-4 py-2 rounded-xl text-sm font-black flex items-center gap-2 shadow-sm text-indigo-100">
                    <span className="opacity-70">🎯</span> {student.class_grade || t('standard_course')}
                </span>
                {(student?.enrollment_status === 'Graduated' || student?.class_grade === 'Graduated') && (
                    <span className="bg-amber-400/30 backdrop-blur-md border border-amber-300/40 px-4 py-2 rounded-xl text-sm font-black flex items-center gap-2 shadow-md text-amber-200">
                        <span>🎓</span> CFAC Certified Graduate
                    </span>
                )}
            </div>
        </div>
      </div>

      {/* CRITICAL ALERTS / GREEN SUCCESS BANNER */}
      {isEnabled('student_portal_fees') && (
          pendingInvoices.length > 0 ? (
              <div className="bg-red-50 border-l-[6px] border-red-500 p-6 md:p-8 rounded-[2rem] shadow-sm relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="absolute -right-4 -bottom-4 text-8xl opacity-5 pointer-events-none">⚠️</div>
                  <div className="relative z-10 text-left flex items-start gap-4">
                      <div className="bg-red-100 p-3.5 rounded-full text-red-600 text-2xl animate-pulse shadow-sm">⚠️</div>
                      <div>
                          <h3 className="text-red-800 font-black text-xl mb-1 tracking-tight">{t('fee_payment_reminder_title')}</h3>
                          <p className="text-red-900/80 font-bold text-sm leading-relaxed">
                              {t('you_have')} <strong>{pendingInvoices.length} {t('pending_fee_invoices')}</strong> {t('totaling')} <strong className="text-red-600">₹{totalPendingAmount.toLocaleString('en-IN')}</strong>. {t('please_clear_them')}
                          </p>
                      </div>
                  </div>
                  <a href="/portal/fees" className="w-full md:w-auto bg-red-600 hover:bg-red-700 text-white font-black px-8 py-4 rounded-2xl shadow-lg transition-transform hover:-translate-y-1 text-center whitespace-nowrap z-10">
                      {t('review_and_pay_now_button')}
                  </a>
              </div>
          ) : (
              <div className="bg-emerald-50 border-l-[6px] border-emerald-500 p-6 md:p-8 rounded-[2rem] shadow-sm relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="absolute -right-4 -bottom-4 text-8xl opacity-5 pointer-events-none">🎉</div>
                  <div className="relative z-10 text-left flex items-start gap-4">
                      <div className="bg-emerald-100 p-3.5 rounded-full text-emerald-600 text-2xl shadow-sm">✓</div>
                      <div>
                          <h3 className="text-emerald-800 font-black text-xl mb-1 tracking-tight">{t('fees_up_to_date_title')}</h3>
                          <p className="text-emerald-900/80 font-bold text-sm leading-relaxed">
                              {t('no_pending_dues_message')}
                          </p>
                      </div>
                  </div>
                  <a href="/portal/fees" className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-black px-8 py-4 rounded-2xl shadow-sm transition-transform hover:-translate-y-1 text-center whitespace-nowrap z-10">
                      {t('view_fee_ledger_button')}
                  </a>
              </div>
          )
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8">
          
          {/* LEFT COLUMN: Academic Progress (Only show if Syllabus is enabled) */}
          <div className={`flex flex-col gap-6 ${isEnabled('syllabus') ? 'md:col-span-7' : 'md:col-span-12'}`}>
              
              {isEnabled('syllabus') && (
                  <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-200 flex flex-col h-full hover:shadow-md transition-shadow relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
                      
                      <div className="flex items-center justify-between mb-5 pl-2">
                          <h3 className="text-xl font-black text-slate-800 flex items-center gap-2"><span className="text-2xl">🎨</span> {t('current_lesson_title')}</h3>
                          <span className="bg-emerald-50 text-emerald-700 text-xs font-black px-4 py-1.5 rounded-xl uppercase tracking-widest border border-emerald-100">{t('week_text')} {currentWeek}</span>
                      </div>
                      
                      <div className="bg-slate-50 rounded-2xl p-6 flex-1 border border-slate-100 flex flex-col justify-center text-center">
                          {currentLesson ? (
                              <>
                                  <p className="text-[10px] font-black text-emerald-600 mb-2 uppercase tracking-widest">{t('ready_to_learn_text')}</p>
                                  <p className="text-2xl font-black text-slate-900 leading-tight">{currentLesson.topic}</p>
                              </>
                          ) : (
                              <div className="text-slate-400">
                                  <span className="text-4xl block mb-2 opacity-50">📅</span>
                                  <p className="font-bold text-sm">{t('no_lesson_scheduled')}</p>
                              </div>
                          )}
                      </div>
                      
                      <a href="/portal/lesson" className="mt-5 w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl text-center transition-transform hover:-translate-y-1 shadow-md">
                          {currentLesson ? t('open_lesson_materials_button') : t('view_lesson_button')}
                      </a>
                  </div>
              )}
          </div>

          {/* RIGHT COLUMN: Quick Links & Campus Board */}
          <div className={`flex flex-col gap-6 ${isEnabled('syllabus') ? 'md:col-span-5' : 'md:col-span-12'}`}>
              
              {/* Quick Action Grid (Dynamically hides disabled elements) */}
              <div className={`grid gap-4 ${isEnabled('syllabus') ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'}`}>
                  
                  {isEnabled('results') && (
                      <a href="/portal/exams" className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200 hover:border-blue-300 hover:bg-blue-50 transition-all flex flex-col items-center text-center group">
                          <div className="w-14 h-14 bg-blue-100/50 rounded-2xl flex items-center justify-center text-2xl mb-3 group-hover:scale-110 transition-transform">📊</div>
                          <h3 className="font-black text-slate-800 text-sm">{t('results_title')}</h3>
                      </a>
                  )}

                  {isEnabled('download_hub') && (
                      <a href="/portal/downloads" className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200 hover:border-purple-300 hover:bg-purple-50 transition-all flex flex-col items-center text-center group">
                          <div className="w-14 h-14 bg-purple-100/50 rounded-2xl flex items-center justify-center text-2xl mb-3 group-hover:scale-110 transition-transform">📥</div>
                          <h3 className="font-black text-slate-800 text-sm">{t('downloads_title')}</h3>
                      </a>
                  )}

                  <a href="/portal/profile" className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200 hover:border-orange-300 hover:bg-orange-50 transition-all flex flex-col items-center text-center group">
                      <div className="w-14 h-14 bg-orange-100/50 rounded-2xl flex items-center justify-center text-2xl mb-3 group-hover:scale-110 transition-transform">🪪</div>
                      <h3 className="font-black text-slate-800 text-sm">{t('my_id_card_title')}</h3>
                  </a>
                  
                  <a href="/portal/olympiad" className="bg-white p-5 rounded-[2rem] shadow-sm border border-slate-200 hover:border-amber-300 hover:bg-amber-50 transition-all flex flex-col items-center text-center group">
                      <div className="w-14 h-14 bg-amber-100/50 rounded-2xl flex items-center justify-center text-2xl mb-3 group-hover:scale-110 transition-transform">🏆</div>
                      <h3 className="font-black text-slate-800 text-sm">{t('olympiad_title')}</h3>
                  </a>
              </div>

              {/* Notice Board Mini-Widget (Only shows if enabled) */}
              {isEnabled('notice_board') && (
                  <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden flex-1 flex flex-col">
                      <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                          <h3 className="font-black text-slate-800 text-sm flex items-center gap-2"><span>📢</span> {t('campus_board_title')}</h3>
                          <a href="/portal/notices" className="text-[9px] font-black text-blue-600 hover:text-blue-800 uppercase tracking-widest bg-blue-50 px-2 py-1 rounded-md">{t('view_all_link')}</a>
                      </div>
                      
                      <div className="p-4 flex-1">
                          {notices.length === 0 ? (
                              <div className="text-center py-6 text-slate-400 h-full flex flex-col justify-center">
                                  <span className="text-3xl block mb-1 opacity-50">📭</span>
                                  <p className="font-bold text-xs">{t('no_announcements_text')}</p>
                              </div>
                          ) : (
                              <div className="space-y-3">
                                  {notices.map(notice => (
                                      <a key={notice.id} href="/portal/notices" className="block group p-3 rounded-2xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all">
                                          <div className="flex gap-3 items-center">
                                              <div className="w-10 h-10 bg-slate-100 text-slate-600 rounded-xl flex items-center justify-center text-lg shrink-0 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                                                  {notice.priority === 'High' ? '🚨' : '📌'}
                                              </div>
                                              <div className="overflow-hidden">
                                                  <h4 className="font-black text-slate-800 group-hover:text-blue-700 transition-colors text-sm truncate">{notice.title}</h4>
                                                  <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">{new Date(notice.created_at).toLocaleDateString('en-IN', {day:'numeric', month:'short'})} • {t('by_text')} {notice.publisher}</p>
                                              </div>
                                          </div>
                                      </a>
                                  ))}
                              </div>
                          )}
                      </div>
                  </div>
              )}
          </div>

      </div>
    </div>
  );
}