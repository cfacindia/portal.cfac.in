=== PORTAL FRONTEND LOGIC SKELETON ===


==================================================
🎨 FRONTEND DESIGN & UI MANIFESTO
==================================================
> **Note to AI:** This project is a frontend-only portal. 
> Heavy JSX/UI code has been truncated from the files below to save context space.
> When generating new components, match the existing design language.
==================================================


--------------------------------------------------
🖥️ FILE: /app/portal/AppTour.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronRight, FiMessageCircle } from 'react-icons/fi';
import { IoLanguage } from 'react-icons/io5';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css'; 

export default function AppTour({ setIsMobileMenuOpen }) {
    const { t, i18n } = useTranslation();
    const [isMobile, setIsMobile] = useState(true);
    
    const [showWelcomeGate, setShowWelcomeGate] = useState(false);
    const [showOtherLangs, setShowOtherLangs] = useState(false);
    
    // Tracks when the tour is actively running
    const [isTourActive, setIsTourActive] = useState(false);
    
    // New state to wait for translations to load
    const [pendingTour, setPendingTour] = useState(false); 

    // ========================================================
    // 🛡️ THE JAVASCRIPT CAPTURE INTERCEPTOR 
    // ========================================================
    useEffect(() => {
        if (!isTourActive) return;

        const blockClicks = (e) => {
            if (e.target.closest('.driver-popover')) return;
            e.preventDefault();
            e.stopPropagation();
        };

        window.addEventListener('click', blockClicks, true);
        window.addEventListener('touchstart', blockClicks, { capture: true, passive: false });

        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/dashboard/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { requestForToken, onMessage, getMessaging } from '../../../firebase';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

export default function StudentDashboardHome() {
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
                          fetch('https://cfac.in/api/student/save-fcm-token', {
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
                          fetch('https://cfac.in/api/student/save-fcm-token', {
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
          return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/dashboard/page.js
--------------------------------------------------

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
                          fetch('https://cfac.in/api/student/save-fcm-token', {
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
                          fetch('https://cfac.in/api/student/save-fcm-token', {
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
          return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/dashboard/portal.cfac.in - page.js
--------------------------------------------------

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
                          fetch('https://cfac.in/api/student/save-fcm-token', {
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
                          fetch('https://cfac.in/api/student/save-fcm-token', {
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
          return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/downloads/page-copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StudentDownloadHub() {
  const [files, setFiles] = useState([]);
  const [schoolName, setSchoolName] = useState('Your School');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          syncAndFetchDownloads(parsed);
      } else { 
          setLoading(false); 
      }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  // THE FIX: Self-Healing Sync
  const syncAndFetchDownloads = async (parsed) => {
      try {
          let myStream = parsed.stream || '';
          let myCourse = parsed.class_grade || '';

          // If they logged in before the update and have no stream saved, fix it silently!
          if (!myStream || !myCourse) {
              const studRes = await fetch('https://cfac.in/api/students');
              if (studRes.ok) {
                  const allStudents = await studRes.json();
                  const me = allStudents.find(s => s.registration_no === parsed.registration_no);
                  if (me) {
                      myStream = me.stream || '';
                      myCourse = me.class_grade || '';
                      
                      // Save it back to localStorage so it never has to do this again
                      parsed.stream = myStream;
                      parsed.class_grade = myCourse;
                      localStorage.setItem('cfac_student', JSON.stringify(parsed));
                  }
              }
          }

          // Fetch the targeted downloads based on the verified DNA
          const url = `https://cfac.in/api/downloads/student?school_code=${parsed.school_code}&stream=${encodeURIComponent(myStream)}&course=${encodeURIComponent(myCourse)}`;
          const res = await fetch(url);
          if (res.ok) setFiles(await res.json());

      } catch (err) {
          console.error("Failed to fetch targeted downloads", err);
      } finally {
          setLoading(false);
      }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/downloads/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentDownloadHub() {
  const { t } = useTranslation();
  const [files, setFiles] = useState([]);
  const [schoolName, setSchoolName] = useState(t('your_school_default'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          syncAndFetchDownloads(parsed);
      } else { 
          setLoading(false); 
      }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  // THE FIX: Self-Healing Sync
  const syncAndFetchDownloads = async (parsed) => {
      try {
          let myStream = parsed.stream || '';
          let myCourse = parsed.class_grade || '';

          // If they logged in before the update and have no stream saved, fix it silently!
          if (!myStream || !myCourse) {
              const studRes = await fetch('https://cfac.in/api/students');
              if (studRes.ok) {
                  const allStudents = await studRes.json();
                  const me = allStudents.find(s => s.registration_no === parsed.registration_no);
                  if (me) {
                      myStream = me.stream || '';
                      myCourse = me.class_grade || '';
                      
                      // Save it back to localStorage so it never has to do this again
                      parsed.stream = myStream;
                      parsed.class_grade = myCourse;
                      localStorage.setItem('cfac_student', JSON.stringify(parsed));
                  }
              }
          }

          // =========================================================================
          // MECHANISM MATCH 1: We tell the backend we are looking for "Students" audience
          // =========================================================================
          const url = `https://cfac.in/api/downloads/student?school_code=${parsed.school_code}&stream=${encodeURIComponent(myStream)}&course=${encodeURIComponent(myCourse)}&audience=Students`;
          const res = await fetch(url);
          
          if (res.ok) {
              const fetchedFiles = await res.json();
              
              // =========================================================================
              // MECHANISM MATCH 2: Hard-coded frontend filter to block 'Teachers' files
              // =========================================================================
              const studentVisibleFiles = fetchedFiles.filter(file => {
              const aud = (file.audience || '').trim().toLowerCase();
              // STRICT ALLOW-LIST: Only allow 'all', 'students', or legacy empty ones
              return aud === 'all' || aud === 'students' || aud === ''; 
              });
              
              setFiles(studentVisibleFiles);
          }

      } catch (err) {
          console.error("Failed to fetch targeted downloads", err);
      } finally {
          setLoading(false);
      }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/events/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StudentEventsBoard() {
  const [events, setEvents] = useState([]);
  const [schoolName, setSchoolName] = useState('Your School');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          fetchEvents(parsed.school_code);
      } else { setLoading(false); }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchEvents = async (schoolCode) => {
      try {
          const res = await fetch(`https://cfac.in/api/events/school/${schoolCode}`);
          if (res.ok) setEvents(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/events/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentEventsBoard() {
  const { t } = useTranslation();
  const [events, setEvents] = useState([]);
  const [schoolName, setSchoolName] = useState(t('your_school_default'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          fetchEvents(parsed.school_code);
      } else { setLoading(false); }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchEvents = async (schoolCode) => {
      try {
          const res = await fetch(`https://cfac.in/api/events/school/${schoolCode}`);
          if (res.ok) setEvents(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/exams/page - Copy.jsx
--------------------------------------------------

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
          const res = await fetch(`https://cfac.in/api/student/results/${encodeURIComponent(regNo)}`);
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

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/exams/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentExaminations() {
  const { t } = useTranslation();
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
          const res = await fetch(`https://cfac.in/api/student/results/${encodeURIComponent(regNo)}`);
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
              title: t('exams_in_progress_title'),
              text: t('exams_in_progress_text')
          };
      } else if (result.result_status === 'Fail') {
          return {
              icon: "💪",
              color: "bg-red-50 border-red-200 text-red-800",
              title: t('keep_your_head_up_title'),
              text: t('keep_your_head_up_text')
          };
      } else if (result.division.toLowerCase().includes('distinction')) {
          return {
              icon: "🏆",
              color: "bg-amber-50 border-amber-200 text-amber-800",
              title: t('outstanding_masterpiece_title'),
              text: t('outstanding_masterpiece_text')
          };
      } else if (result.division.toLowerCase().includes('1st') || result.division.toLowerCase().includes('first')) {
          return {
              icon: "🌟",
              color: "bg-emerald-50 border-emerald-200 text-emerald-800",
              title: t('brilliant_effort_title'),
              text: t('brilliant_effort_text')
          };
      } else {
          return {
              icon: "👍",
              color: "bg-indigo-50 border-indigo-200 text-indigo-800",
              title: t('good_work_title'),
              text: t('good_work_text')
          };
      }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/fees/page - Copy (2).js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';

export default function FeeDetailsPage() {
  const router = useRouter();
  
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  // Payment Modal State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);

  // RAZORPAY CONFIG
  const RAZORPAY_API_KEY = "rzp_live_CoJvdRXbYzhkq8"; 

  // ==========================================
  // HARDWARE BACK BUTTON FIX FOR MODALS
  // ==========================================
  useEffect(() => {
      const handleBackButton = () => {
          if (selectedInvoice) {
              setSelectedInvoice(null);
          }
      };

      window.addEventListener('popstate', handleBackButton);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/fees/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';

export default function FeeDetailsPage() {
  const router = useRouter();
  
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  // Payment Modal State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);

  // RAZORPAY CONFIG
  const RAZORPAY_API_KEY = "rzp_live_CoJvdRXbYzhkq8"; 

  // ==========================================
  // HARDWARE BACK BUTTON FIX FOR MODALS
  // ==========================================
  useEffect(() => {
      const handleBackButton = () => {
          // If the payment modal is open, close it!
          if (selectedInvoice) {
              setSelectedInvoice(null);
          }
      };

      window.addEventListener('popstate', handleBackButton);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/fees/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { 
    FaWallet, FaHistory, FaArrowUp, FaArrowDown, 
    FaFileInvoiceDollar, FaChevronRight, FaShieldAlt, 
    FaCheckCircle, FaExclamationTriangle, FaHourglassHalf, 
    FaCheck, FaCopy, FaDownload, FaBuilding, FaCreditCard, 
    FaRupeeSign, FaLock, FaBolt, FaTimes, FaStar
} from 'react-icons/fa';

export default function FeeDetailsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  // Payment Modal State
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [bulkAvailableInvoices, setBulkAvailableInvoices] = useState([]); 
  const [isBulkPayment, setIsBulkPayment] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);

  // --- NEW: STUDENT WALLET STATES ---
  const [walletHistory, setWalletHistory] = useState([]);
  const [liveWalletBalance, setLiveWalletBalance] = useState(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // RAZORPAY CONFIG
  const RAZORPAY_API_KEY = "rzp_live_CoJvdRXbYzhkq8"; 

  // ==========================================
  // HARDWARE BACK BUTTON FIX FOR MODALS
  // ==========================================
  useEffect(() => {
      const handleBackButton = () => {
          if (selectedInvoices.length > 0) {
              setSelectedInvoices([]);
          }
          if (showHistoryModal) {
              setShowHistoryModal(false);
          }
      };

      window.addEventListener('popstate', handleBackButton);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/gallery/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StudentHallOfFame() {
    const [student, setStudent] = useState(null);
    const [schoolName, setSchoolName] = useState('');
    const [artworks, setArtworks] = useState([]);
    const [customConfig, setCustomConfig] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInitialData = async () => {
            const stored = localStorage.getItem('cfac_student');
            if (!stored) { setLoading(false); return; }
            const parsed = JSON.parse(stored);
            setStudent(parsed);
            
            try {
                const schRes = await fetch(`https://cfac.in/api/schools/code/${parsed.school_code}`);
                const schData = await schRes.json();
                setSchoolName(schData.name || parsed.school_code);
                
                let features = {};
                try { features = typeof schData.features_config === 'string' ? JSON.parse(schData.features_config) : (schData.features_config || {}); } catch(e){}
                setCustomConfig(features.gallery_custom || null);
                
                const galRes = await fetch(`https://cfac.in/api/gallery/${parsed.school_code}`);
                if (galRes.ok) setArtworks(await galRes.json());
            } catch (e) {} finally { setLoading(false); }
        };
        fetchInitialData();
    }, []);

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/gallery/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentHallOfFame() {
    const { t } = useTranslation();
    const [student, setStudent] = useState(null);
    const [schoolName, setSchoolName] = useState('');
    const [artworks, setArtworks] = useState([]);
    const [customConfig, setCustomConfig] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInitialData = async () => {
            const stored = localStorage.getItem('cfac_student');
            if (!stored) { setLoading(false); return; }
            const parsed = JSON.parse(stored);
            setStudent(parsed);
            
            try {
                const schRes = await fetch(`https://cfac.in/api/schools/code/${parsed.school_code}`);
                const schData = await schRes.json();
                setSchoolName(schData.name || parsed.school_code);
                
                let features = {};
                try { features = typeof schData.features_config === 'string' ? JSON.parse(schData.features_config) : (schData.features_config || {}); } catch(e){}
                setCustomConfig(features.gallery_custom || null);
                
                const galRes = await fetch(`https://cfac.in/api/gallery/${parsed.school_code}`);
                if (galRes.ok) setArtworks(await galRes.json());
            } catch (e) {} finally { setLoading(false); }
        };
        fetchInitialData();
    }, []);

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/layout - Copy (2).js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter, usePathname } from 'next/navigation';
import { SplashScreen } from '@capacitor/splash-screen';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import AppTour from './AppTour';
import { 
  FiHome, FiUser, FiBook, FiBookOpen, FiCreditCard, FiDownloadCloud, 
  FiBell, FiFileText, FiCalendar, FiImage, FiAward, FiGlobe, FiMenu, 
  FiX, FiLogOut, FiLock, FiMail, FiInfo, FiChevronDown, FiAlertCircle,
  FiBriefcase, FiStar, FiFacebook, FiInstagram, FiPlayCircle
} from 'react-icons/fi';
import { SafeArea } from 'capacitor-plugin-safe-area';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NavigationBar } from '@capgo/capacitor-navigation-bar';

export default function PortalLayout({ children }) {
  const { t, i18n } = useTranslation();
  const router = useRouter(); // <--- ADD THIS
  const pathname = usePathname(); // <--- ADD THIS
  
  const [studentData, setStudentData] = useState(null);
  const [firstName, setFirstName] = useState(t('student_default_name', 'Student'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [schoolFeatures, setSchoolFeatures] = useState({});
  const [enableTransitions, setEnableTransitions] = useState(false);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  const [pushHistory, setPushHistory] = useState([]);
  
  // ==========================================
  // LANGUAGE SWITCHER STATES & LOGIC
  // ==========================================
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);

  const languages = [
    { code: 'en', label: t('lang_english'), native: 'English', flag: '🇮🇳' },
    { code: 'bn', label: t('lang_bengali'), native: 'বাংলা', flag: '🇮🇳' },
    { code: 'hi', label: t('lang_hindi'), native: 'हिन्दी', flag: '🇮🇳' },
    { code: 'gu', label: t('lang_gujarati'), native: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'mr', label: t('lang_marathi'), native: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', label: t('lang_tamil'), native: 'தமிழ்', flag: '🇮🇳' },
    { code: 'tl', label: t('lang_telugu'), native: 'తెలుగు', flag: '🇮🇳' },
    { code: 'kn', label: t('lang_kannada'), native: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'ml', label: t('lang_malayalam'), native: 'മലയാളം', flag: '🇮🇳' },
    { code: 'pn', label: t('lang_punjabi'), native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'od', label: t('lang_odia'), native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
    { code: 'asm', label: t('lang_assamese'), native: 'অসমীয়া', flag: '🇮🇳' }
  ];

  const handleLanguageSelect = (langCode) => {
    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
    if (langCode === 'en') {
      i18n.changeLanguage('en');
      setCurrentLang('en');
      localStorage.setItem('cfac_language', 'en');
      setIsLangMenuOpen(false);
    } else {
      setPendingLang(langCode);
      setShowDisclaimer(true);
      setIsLangMenuOpen(false);
    }
  };

  const confirmLanguageSwitch = () => {
    try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
    i18n.changeLanguage(pendingLang);
    setCurrentLang(pendingLang);
    localStorage.setItem('cfac_language', pendingLang);
    setShowDisclaimer(false);
  };
  // ==========================================

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passForm, setPassForm] = useState({ dob: '', newPassword: '', confirmPassword: '' });
  const [passStatus, setPassStatus] = useState({ loading: false, error: '', success: '' });

  const [pageAnimation, setPageAnimation] = useState('app-page-enter');

  useEffect(() => {
    const savedLang = localStorage.getItem('cfac_language');
    if (savedLang) {
      setCurrentLang(savedLang);
      i18n.changeLanguage(savedLang);
    }
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(meta);

    // ==========================================
    // CAPACITOR NATIVE PLUGINS INJECTION
    // ==========================================
    try {
        SafeArea.getSafeAreaInsets().then(({ insets }) => {
            document.documentElement.style.setProperty('--dynamic-safe-bottom', `${insets.bottom}px`);
        });

        SafeArea.addListener('safeAreaChanged', data => {
            document.documentElement.style.setProperty('--dynamic-safe-bottom', `${data.insets.bottom}px`);
        });

        NavigationBar.setColor({ color: '#ffffff', darkButtons: true }).catch(() => {});
        
        // Hide the native splash screen smoothly now that React is ready!
        SplashScreen.hide().catch(() => {});
    } catch (e) {
        console.warn('Capacitor initialization skipped (likely in browser).');
    }

    setMounted(true);
    
    const storedStudent = localStorage.getItem('cfac_student');
    if (!storedStudent && pathname !== '/portal/login') { // <-- Changed to pathname
      router.push('/portal/login'); // <-- Upgraded to smooth router push!
      return;
    }
    
    if (storedStudent) {
      const parsed = JSON.parse(storedStudent);
      fetchFullProfile(parsed.registration_no);
      fetchNotifications(parsed.registration_no);
      fetchLiveFeatures(parsed.school_code);
    }

    const transitionTimer = setTimeout(() => setEnableTransitions(true), 150);
	const syncPushes = () => setPushHistory(JSON.parse(localStorage.getItem('cfac_pushes') || '[]'));
    syncPushes();
    window.addEventListener('cfac_push_received', syncPushes);
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/layout - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter, usePathname } from 'next/navigation';
import { SplashScreen } from '@capacitor/splash-screen';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import AppTour from './AppTour';
import { 
  FiHome, FiUser, FiBook, FiBookOpen, FiCreditCard, FiDownloadCloud, 
  FiBell, FiFileText, FiCalendar, FiImage, FiAward, FiGlobe, FiMenu, 
  FiX, FiLogOut, FiLock, FiMail, FiInfo, FiChevronDown, FiAlertCircle,
  FiBriefcase, FiStar, FiFacebook, FiInstagram, FiPlayCircle
} from 'react-icons/fi';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NavigationBar } from '@capgo/capacitor-navigation-bar';

export default function PortalLayout({ children }) {
  const { t, i18n } = useTranslation();
  const router = useRouter(); // <--- ADD THIS
  const pathname = usePathname(); // <--- ADD THIS
  
  const [studentData, setStudentData] = useState(null);
  const [firstName, setFirstName] = useState(t('student_default_name', 'Student'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [schoolFeatures, setSchoolFeatures] = useState({});
  const [enableTransitions, setEnableTransitions] = useState(false);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  const [pushHistory, setPushHistory] = useState([]);
  
  // ==========================================
  // LANGUAGE SWITCHER STATES & LOGIC
  // ==========================================
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);

  const languages = [
    { code: 'en', label: t('lang_english'), native: 'English', flag: '🇮🇳' },
    { code: 'bn', label: t('lang_bengali'), native: 'বাংলা', flag: '🇮🇳' },
    { code: 'hi', label: t('lang_hindi'), native: 'हिन्दी', flag: '🇮🇳' },
    { code: 'gu', label: t('lang_gujarati'), native: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'mr', label: t('lang_marathi'), native: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', label: t('lang_tamil'), native: 'தமிழ்', flag: '🇮🇳' },
    { code: 'tl', label: t('lang_telugu'), native: 'తెలుగు', flag: '🇮🇳' },
    { code: 'kn', label: t('lang_kannada'), native: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'ml', label: t('lang_malayalam'), native: 'മലയാളം', flag: '🇮🇳' },
    { code: 'pn', label: t('lang_punjabi'), native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'od', label: t('lang_odia'), native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
    { code: 'asm', label: t('lang_assamese'), native: 'অসমীয়া', flag: '🇮🇳' }
  ];

  const handleLanguageSelect = (langCode) => {
    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
    if (langCode === 'en') {
      i18n.changeLanguage('en');
      setCurrentLang('en');
      localStorage.setItem('cfac_language', 'en');
      setIsLangMenuOpen(false);
    } else {
      setPendingLang(langCode);
      setShowDisclaimer(true);
      setIsLangMenuOpen(false);
    }
  };

  const confirmLanguageSwitch = () => {
    try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
    i18n.changeLanguage(pendingLang);
    setCurrentLang(pendingLang);
    localStorage.setItem('cfac_language', pendingLang);
    setShowDisclaimer(false);
  };
  // ==========================================

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passForm, setPassForm] = useState({ dob: '', newPassword: '', confirmPassword: '' });
  const [passStatus, setPassStatus] = useState({ loading: false, error: '', success: '' });

  const [pageAnimation, setPageAnimation] = useState('app-page-enter');

  useEffect(() => {
    const savedLang = localStorage.getItem('cfac_language');
    if (savedLang) {
      setCurrentLang(savedLang);
      i18n.changeLanguage(savedLang);
    }
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(meta);

    // ==========================================
    // CAPACITOR NATIVE PLUGINS INJECTION
    // ==========================================
    try {
        NavigationBar.setColor({ color: '#ffffff', darkButtons: true }).catch(() => {});
        
        // Hide the native splash screen smoothly now that React is ready!
        SplashScreen.hide().catch(() => {});
    } catch (e) {
        console.warn('Capacitor initialization skipped (likely in browser).');
    }

    setMounted(true);
    
    const storedStudent = localStorage.getItem('cfac_student');
    if (!storedStudent && pathname !== '/portal/login') { // <-- Changed to pathname
      router.push('/portal/login'); // <-- Upgraded to smooth router push!
      return;
    }
    
    if (storedStudent) {
      const parsed = JSON.parse(storedStudent);
      fetchFullProfile(parsed.registration_no);
      fetchNotifications(parsed.registration_no);
      fetchLiveFeatures(parsed.school_code);
    }

    const transitionTimer = setTimeout(() => setEnableTransitions(true), 150);
	const syncPushes = () => setPushHistory(JSON.parse(localStorage.getItem('cfac_pushes') || '[]'));
    syncPushes();
    window.addEventListener('cfac_push_received', syncPushes);
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/layout.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter, usePathname } from 'next/navigation';
import { SplashScreen } from '@capacitor/splash-screen';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import AppTour from './AppTour';
import { 
  FiHome, FiUser, FiBook, FiBookOpen, FiCreditCard, FiDownloadCloud, 
  FiBell, FiFileText, FiCalendar, FiImage, FiAward, FiGlobe, FiMenu, 
  FiX, FiLogOut, FiLock, FiMail, FiInfo, FiChevronDown, FiAlertCircle,
  FiBriefcase, FiStar, FiFacebook, FiInstagram, FiPlayCircle
} from 'react-icons/fi';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NavigationBar } from '@capgo/capacitor-navigation-bar';
import { App as CapacitorApp } from '@capacitor/app'; // <--- NEW: Added Capacitor App Plugin

export default function PortalLayout({ children }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  
  const [studentData, setStudentData] = useState(null);
  const [firstName, setFirstName] = useState(t('student_default_name', 'Student'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [schoolFeatures, setSchoolFeatures] = useState({});
  const [enableTransitions, setEnableTransitions] = useState(false);
  const [vaultAccounts, setVaultAccounts] = useState([]);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  const [pushHistory, setPushHistory] = useState([]);
  
  // ==========================================
  // LANGUAGE SWITCHER STATES & LOGIC
  // ==========================================
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);

  const languages = [
    { code: 'en', label: t('lang_english'), native: 'English', flag: '🇮🇳' },
    { code: 'bn', label: t('lang_bengali'), native: 'বাংলা', flag: '🇮🇳' },
    { code: 'hi', label: t('lang_hindi'), native: 'हिन्दी', flag: '🇮🇳' },
    { code: 'gu', label: t('lang_gujarati'), native: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'mr', label: t('lang_marathi'), native: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', label: t('lang_tamil'), native: 'தமிழ்', flag: '🇮🇳' },
    { code: 'tl', label: t('lang_telugu'), native: 'తెలుగు', flag: '🇮🇳' },
    { code: 'kn', label: t('lang_kannada'), native: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'ml', label: t('lang_malayalam'), native: 'മലയാളം', flag: '🇮🇳' },
    { code: 'pn', label: t('lang_punjabi'), native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'od', label: t('lang_odia'), native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
    { code: 'asm', label: t('lang_assamese'), native: 'অসমীয়া', flag: '🇮🇳' }
  ];

  const handleLanguageSelect = (langCode) => {
    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
    if (langCode === 'en') {
      i18n.changeLanguage('en');
      setCurrentLang('en');
      localStorage.setItem('cfac_language', 'en');
      setIsLangMenuOpen(false);
    } else {
      setPendingLang(langCode);
      setShowDisclaimer(true);
      setIsLangMenuOpen(false);
    }
  };

  const confirmLanguageSwitch = () => {
    try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
    i18n.changeLanguage(pendingLang);
    setCurrentLang(pendingLang);
    localStorage.setItem('cfac_language', pendingLang);
    setShowDisclaimer(false);
  };
  // ==========================================

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passForm, setPassForm] = useState({ dob: '', newPassword: '', confirmPassword: '' });
  const [passStatus, setPassStatus] = useState({ loading: false, error: '', success: '' });

  const [pageAnimation, setPageAnimation] = useState('app-page-enter');

  useEffect(() => {
    const savedLang = localStorage.getItem('cfac_language');
    if (savedLang) {
      setCurrentLang(savedLang);
      i18n.changeLanguage(savedLang);
    }
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(meta);

    // ==========================================
    // CAPACITOR NATIVE PLUGINS INJECTION (SMART TIMING)
    // ==========================================
    try {
        NavigationBar.setColor({ color: '#ffffff', darkButtons: true }).catch(() => {});
        
        // THE FIX: Hold the Splash Screen until the UI is perfectly styled
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                setTimeout(() => SplashScreen.hide().catch(() => {}), 150);
            });
        } else {
            setTimeout(() => SplashScreen.hide().catch(() => {}), 800);
        }
    } catch (e) {
        console.warn('Capacitor initialization skipped (likely in browser).');
    }

    setMounted(true);

    // ==========================================
    // NEW: NATIVE HARDWARE BACK BUTTON
    // ==========================================
    try {
        CapacitorApp.addListener('backButton', ({ canGoBack }) => {
            if (canGoBack) {
                window.history.back();
            } else {
                CapacitorApp.exitApp();
            }
        });
    } catch (e) {
        console.warn('Capacitor App plugin not loaded (likely testing in browser).');
    }
    // ==========================================
	
	// --- NEW: LOAD VAULT ON BOOT ---
    setVaultAccounts(JSON.parse(localStorage.getItem('cfac_vault') || '[]'));
    
    const storedStudent = localStorage.getItem('cfac_student');
    
    if (!storedStudent && pathname !== '/portal/login') { 
      router.push('/portal/login'); 
      return;
    }
    
    if (storedStudent) {
      const parsed = JSON.parse(storedStudent);
      
      // 👉 FIX: The Passive Gatekeeper Intercept
      if (parsed.enrollment_type === 'Solo' || parsed.enrollment_type === 'School_Olympiad_Only') {
          // Stop ERP execution and beam them to the Olympiad server immediately
          const tokenPayload = { 
              id: parsed.id, 
              name: parsed.name || parsed.full_name || parsed.first_name || 'Student', 
              email: parsed.email, 
              role: 'Student',
              enrollment_type: parsed.enrollment_type
          };
          const jsonString = JSON.stringify(tokenPayload);
          const base64String = btoa(encodeURIComponent(jsonString));
          const token = encodeURIComponent(base64String); 
          
          const hostname = window.location.hostname;
          const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('172.');
          const baseUrl = isLocal ? `http://${hostname}:3000` : 'https://cfac.in';
          
          window.location.replace(`${baseUrl}/art-olympiad-2026/student/dashboard?source=direct&handover=${token}`);
          return; 
      }

      // If they are regular School_Associated students, proceed as normal
      fetchFullProfile(parsed.registration_no);
      fetchNotifications(parsed.registration_no);
      fetchLiveFeatures(parsed.school_code);
    }

    const transitionTimer = setTimeout(() => setEnableTransitions(true), 150);
	const syncPushes = () => setPushHistory(JSON.parse(localStorage.getItem('cfac_pushes') || '[]'));
    syncPushes();
    window.addEventListener('cfac_push_received', syncPushes);
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/lesson/page - Copy (2).js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

// =========================================================================
// IMPORTANT FOR VS CODE: Uncomment these 2 lines and delete the 3 mock lines below!
// import { useRouter, usePathname } from 'next/navigation';
// import Link from 'next/link';
// =========================================================================

// --- DELETE THESE 3 MOCKS IN VS CODE ---
const useRouter = () => ({ push: (path) => console.log('Navigating to:', path) });
const usePathname = () => '/portal/syllabus';
const Link = ({ children, href, onClick, className }) => (
  <a href={href} onClick={(e) => { e.preventDefault(); if(onClick) onClick(); }} className={className}>{children}</a>
);
// ---------------------------------------

export default function SyllabusPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [student, setStudent] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentRealWeek, setCurrentRealWeek] = useState(1);
  const [activeWeek, setActiveWeek] = useState(1);
  const sliderRef = useRef(null);

  // Premium Pop-up viewer states
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDirection, setSlideDirection] = useState('next');
  const touchStartX = useRef(0);

  const totalWeeks = 52; 
  const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setDragOffset(0); // Reset drag state when closed
    }
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/lesson/page - Copy (3).js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

// =========================================================================
// IMPORTANT FOR VS CODE: Uncomment these 2 lines and delete the 3 mock lines below!
// import { useRouter, usePathname } from 'next/navigation';
// import Link from 'next/link';
// =========================================================================

// --- DELETE THESE 3 MOCKS IN VS CODE ---
const useRouter = () => ({ push: (path) => console.log('Navigating to:', path) });
const usePathname = () => '/portal/syllabus';
const Link = ({ children, href, onClick, className }) => (
  <a href={href} onClick={(e) => { e.preventDefault(); if(onClick) onClick(); }} className={className}>{children}</a>
);
// ---------------------------------------

export default function SyllabusPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [student, setStudent] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentRealWeek, setCurrentRealWeek] = useState(1);
  const [activeWeek, setActiveWeek] = useState(1);
  const sliderRef = useRef(null);

  // Premium Pop-up viewer states
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDirection, setSlideDirection] = useState('next');
  const touchStartX = useRef(0);

  const totalWeeks = 52; 
  const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setDragOffset(0); // Reset drag state when closed
    }
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/lesson/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// =========================================================================
// IMPORTANT FOR VS CODE: Uncomment these 2 lines and delete the 3 mock lines below!
// import { useRouter, usePathname } from 'next/navigation';
// import Link from 'next/link';
// =========================================================================

// --- DELETE THESE 3 MOCKS IN VS CODE ---
const useRouter = () => ({ push: (path) => console.log('Navigating to:', path) });
const usePathname = () => '/portal/syllabus';
const Link = ({ children, href, onClick, className }) => (
  <a href={href} onClick={(e) => { e.preventDefault(); if(onClick) onClick(); }} className={className}>{children}</a>
);
// ---------------------------------------

export default function SyllabusPage() {
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [student, setStudent] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentRealWeek, setCurrentRealWeek] = useState(1);
  const [activeWeek, setActiveWeek] = useState(1);
  const sliderRef = useRef(null);

  // Premium Pop-up viewer states
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDirection, setSlideDirection] = useState('next');
  const touchStartX = useRef(0);

  const totalWeeks = 52; 
  const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setDragOffset(0); // Reset drag state when closed
    }
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/lesson/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

// =========================================================================
// IMPORTANT FOR VS CODE: Uncomment these 2 lines and delete the 3 mock lines below!
// import { useRouter, usePathname } from 'next/navigation';
// import Link from 'next/link';
// =========================================================================

// --- DELETE THESE 3 MOCKS IN VS CODE ---
const useRouter = () => ({ push: (path) => console.log('Navigating to:', path) });
const usePathname = () => '/portal/syllabus';
const Link = ({ children, href, onClick, className }) => (
  <a href={href} onClick={(e) => { e.preventDefault(); if(onClick) onClick(); }} className={className}>{children}</a>
);
// ---------------------------------------

export default function SyllabusPage() {
  const { t, i18n } = useTranslation(); // Add i18n here
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [student, setStudent] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentRealWeek, setCurrentRealWeek] = useState(1);
  const [activeWeek, setActiveWeek] = useState(1);
  const sliderRef = useRef(null);

  // Translation States
  const [translatedActiveLesson, setTranslatedActiveLesson] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');

  // Premium Pop-up viewer states
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDirection, setSlideDirection] = useState('next');
  const touchStartX = useRef(0);

  const totalWeeks = 52; 
  const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setDragOffset(0); // Reset drag state when closed
    }
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/login/page - Copy.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { SplashScreen } from '@capacitor/splash-screen'; 
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export default function StudentLogin() {
  const [regNumber, setRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetRegNumber, setResetRegNumber] = useState('');
  const [resetDob, setResetDob] = useState('');
  
  const [bioAvailable, setBioAvailable] = useState(false);
  const [showBioSetup, setShowBioSetup] = useState(false);
  const [tempStudentData, setTempStudentData] = useState(null);

  const [formReady, setFormReady] = useState(false);
  
  // --- MULTI-ACCOUNT VAULT STATES ---
  const [vaultAccounts, setVaultAccounts] = useState([]);
  const [showSelector, setShowSelector] = useState(false);

  // =======================================================================
  // NEW: THE SMART ROUTER ENGINE (WITH MOBILE NETWORK DETECTION)
  // =======================================================================
  const routeStudent = (studentData) => {
      // 1. Save to local storage
      localStorage.setItem('cfac_student', JSON.stringify(studentData));

      // 2. Read the enrollment type
      const enrollment = studentData.enrollment_type;

      // 3. If they are Purely Olympiad students, beam them across!
      if (enrollment === 'Solo' || enrollment === 'School_Olympiad_Only') {
          try {
              const tokenPayload = { 
                  id: studentData.id, 
                  name: studentData.full_name || studentData.name || 'Student', 
                  email: studentData.email, 
                  role: 'Student',
                  enrollment_type: studentData.enrollment_type
              };
              
              const jsonString = JSON.stringify(tokenPayload);
              const base64String = btoa(encodeURIComponent(jsonString));
              const token = encodeURIComponent(base64String); 
              
              // --- THE FIX: SMART IP DETECTION ---
              const hostname = window.location.hostname;
              const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('172.');
              
              // If local, use the EXACT IP address being tested on, otherwise use live
              const baseUrl = isLocal ? `http://${hostname}:3000` : 'https://cfac.in';
              
              window.location.href = `${baseUrl}/art-olympiad-2026/student/dashboard?source=direct&handover=${token}`;
          } catch (e) {
              console.error("Routing error", e);
              window.location.href = '/portal/dashboard'; 
          }
      } 
      // 4. Regular ERP students stay in the app
      else {
          window.location.href = '/portal/dashboard';
      }
  };
  // =======================================================================

 useEffect(() => {
    const initApp = async () => {
        let isBioSupported = false;
        try {
            const result = await NativeBiometric.isAvailable();
            isBioSupported = result.isAvailable;
            setBioAvailable(result.isAvailable);
        } catch (e) {
            console.warn("Biometrics not available.");
        }

        const savedVault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
        const isBioEnabled = localStorage.getItem('cfac_bio_enabled') === 'true';
        const activeStudentStr = localStorage.getItem('cfac_student');
        const isAddingAccount = sessionStorage.getItem('cfac_add_account') === 'true';

        // =======================================================
        // THE FIX: SMART SPLASH SCREEN TIMING (ANTI-FOUC)
        // =======================================================
        const safelyRevealApp = async () => {
            setFormReady(true);
            try { await SplashScreen.hide(); } catch (e) {}
        };

        const waitForStyles = () => {
            // Wait for the 'Outfit' font and all CSS to physically finish rendering
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => setTimeout(safelyRevealApp, 150));
            } else {
                // Safe fallback for older devices
                setTimeout(safelyRevealApp, 800);
            }
        };
        // =======================================================

        // 1. If the user clicked "Add Account"
        if (isAddingAccount) {
            sessionStorage.removeItem('cfac_add_account');
            waitForStyles();
            return;
        }

        // 2. If multiple accounts are saved and nobody is currently active
        if (savedVault.length > 0 && !activeStudentStr) {
            setVaultAccounts(savedVault);
            setShowSelector(true);
            waitForStyles();
            return;
        }

        // 3. Single Account with Fingerprint
        if (isBioEnabled && isBioSupported && activeStudentStr) {
            waitForStyles();
            setTimeout(() => handleBiometricLogin(), 800); 
        } 
        // 4. Account is already actively logged in - BUT check if we were forced to login screen
        else if (activeStudentStr) {
            const params = new URLSearchParams(window.location.search);
            if (params.get('force') === 'login') {
                // If forced, clear the active student to show the login screen
                localStorage.removeItem('cfac_student');
                waitForStyles(); 
            } else {
                window.location.href = '/portal/dashboard';
            }
        }
        // 5. First time ever opening the app
        else {
            waitForStyles();
        }
    };

    initApp();
  }, []);

  const executeLogin = async (regId, pass) => {
      setLoading(true);
      try {
          const response = await fetch('https://cfac.in/api/student/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ registration_no: regId, password: pass })
          });
          
          const contentType = response.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
             const errorText = await response.text();
             alert("Server Error Details:\n\n" + errorText.substring(0, 150) + "...");
             setLoading(false);
             return;
          }

          const data = await response.json();
          
          if (response.ok) {
              try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
              
              // --- CORE VAULT SAVING LOGIC ---
              let vault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
              vault = vault.filter(acc => acc.registration_no !== data.student.registration_no);
              vault.unshift(data.student);
              if (vault.length > 3) vault.pop(); 
              localStorage.setItem('cfac_vault', JSON.stringify(vault));
              // -------------------------------
              
              const isBioSetup = localStorage.getItem('cfac_bio_enabled');
              if (bioAvailable && !isBioSetup) {
                  setTempStudentData(data.student);
                  setShowBioSetup(true);
                  setLoading(false);
              } else {
                  // --- FIX: Use the Smart Router here ---
                  routeStudent(data.student);
              }
          } else {
              try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
              alert('❌ ' + data.error);
              setLoading(false);
          }
      } catch (err) {
          alert('Connection Error: ' + err.message);
          setLoading(false);
      }
  };

  const handleLogin = (e) => {
      e.preventDefault();
      executeLogin(regNumber, password);
  };

  const handleBiometricLogin = async () => {
      try {
          try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
          await NativeBiometric.verifyIdentity({ reason: "Log in to My CFAC App", title: "My CFAC Login" });
          const credentials = await NativeBiometric.getCredentials({ server: "cfac.in" });
          executeLogin(credentials.username, credentials.password);
      } catch (e) {
          localStorage.removeItem('cfac_bio_enabled');
          setFormReady(true);
      }
  };

  const confirmBioSetup = async () => {
      try {
          try { await NativeBiometric.deleteCredentials({ server: "cfac.in" }); } catch(e){}
          await NativeBiometric.setCredentials({ username: regNumber, password: password, server: "cfac.in" });
          localStorage.setItem('cfac_bio_enabled', 'true');
          try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
      } catch (e) { }
      // --- FIX: Use the Smart Router here too ---
      routeStudent(tempStudentData);
  };

  const skipBioSetup = () => {
      // --- FIX: Use the Smart Router here too ---
      routeStudent(tempStudentData);
  };

  const handleVerifyIdentity = (e) => {
    e.preventDefault();
    setResetStep(2); 
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/login/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { SplashScreen } from '@capacitor/splash-screen'; 
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export default function StudentLogin() {
  const [regNumber, setRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetRegNumber, setResetRegNumber] = useState('');
  const [resetDob, setResetDob] = useState('');
  
  const [bioAvailable, setBioAvailable] = useState(false);
  const [showBioSetup, setShowBioSetup] = useState(false);
  const [tempStudentData, setTempStudentData] = useState(null);

  const [formReady, setFormReady] = useState(false);
  
  // --- MULTI-ACCOUNT VAULT STATES ---
  const [vaultAccounts, setVaultAccounts] = useState([]);
  const [showSelector, setShowSelector] = useState(false);

  // =======================================================================
  // NEW: THE SMART ROUTER ENGINE (WITH MOBILE NETWORK DETECTION)
  // =======================================================================
  const routeStudent = (studentData) => {
      // 1. Save to local storage
      localStorage.setItem('cfac_student', JSON.stringify(studentData));

      // 👉 THE SILVER BULLET: Drop the splash screen on the stable origin BEFORE jumping.
      // This guarantees the Capacitor bridge is active when the command fires.
      try {
          SplashScreen.hide().catch(() => {});
      } catch (e) {}

      // 2. Read the enrollment type
      const enrollment = studentData.enrollment_type;

      // 3. If they are Purely Olympiad students, beam them across!
      if (enrollment === 'Solo' || enrollment === 'School_Olympiad_Only') {
          try {
              const tokenPayload = { 
                  id: studentData.id, 
                  name: studentData.full_name || studentData.name || 'Student', 
                  email: studentData.email, 
                  role: 'Student',
                  enrollment_type: studentData.enrollment_type
              };
              
              const jsonString = JSON.stringify(tokenPayload);
              const base64String = btoa(encodeURIComponent(jsonString));
              const token = encodeURIComponent(base64String); 
              
              // --- THE FIX: SMART IP DETECTION ---
              const hostname = window.location.hostname;
              const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('172.');
              
              // If local, use the EXACT IP address being tested on, otherwise use live
              const baseUrl = isLocal ? `http://${hostname}:3000` : 'https://cfac.in';
              
              window.location.href = `${baseUrl}/art-olympiad-2026/student/dashboard?source=direct&handover=${token}`;
          } catch (e) {
              console.error("Routing error", e);
              window.location.href = '/portal/dashboard'; 
          }
      } 
      // 4. Regular ERP students stay in the app
      else {
          window.location.href = '/portal/dashboard';
      }
  };
  // =======================================================================

 useEffect(() => {
    const initApp = async () => {
        let isBioSupported = false;
        try {
            const result = await NativeBiometric.isAvailable();
            isBioSupported = result.isAvailable;
            setBioAvailable(result.isAvailable);
        } catch (e) {
            console.warn("Biometrics not available.");
        }

        // 🔐 STORAGE SEGREGATION: Pull both vaults cleanly
        const savedVault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
        const savedOlyVault = JSON.parse(localStorage.getItem('olympiad_vault') || '[]');
        
        const isBioEnabled = localStorage.getItem('cfac_bio_enabled') === 'true';
        
        // 👉 FIX 1: Change to 'let' so we can update them if force=login is active
        let activeStudentStr = localStorage.getItem('cfac_student');
        let activeOlyStr = localStorage.getItem('olympiad_active_session');
        
        const isAddingAccount = sessionStorage.getItem('cfac_add_account') === 'true';

        // =======================================================
        // THE SMART SPLASH SCREEN TIMING (ANTI-FOUC)
        // =======================================================
        const safelyRevealApp = async () => {
            setFormReady(true);
            try { await SplashScreen.hide(); } catch (e) {}
        };

        const waitForStyles = () => {
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => setTimeout(safelyRevealApp, 150));
            } else {
                setTimeout(safelyRevealApp, 800);
            }
        };
        // =======================================================

        // 1. If the user clicked "Add Account"
        if (isAddingAccount) {
            sessionStorage.removeItem('cfac_add_account');
            waitForStyles();
            return;
        }

        const params = new URLSearchParams(window.location.search);
        const isForceLogin = params.get('force') === 'login';

        // 👉 FIX 2: Process 'force=login' BEFORE evaluating vaults!
        // This ensures the active session is wiped first, allowing the vault logic to trigger.
        if (isForceLogin) {
            localStorage.removeItem('cfac_student');
            localStorage.removeItem('olympiad_active_session');
            activeStudentStr = null;
            activeOlyStr = null;
            
            // Clean the URL so a manual refresh doesn't cause weird side effects
            window.history.replaceState({}, document.title, window.location.pathname);
        }

        // 2. CHECK FOR ACTIVE OLYMPIAD SESSION (Option B Live Clearance Relay)
        if (activeOlyStr) {
            try {
                const sessionUser = JSON.parse(activeOlyStr);
                const relayRes = await fetch(`/api/student/dashboard?regNo=${sessionUser.registration_no || sessionUser.registration_id}`);
                
                if (relayRes.ok) {
                    const freshData = await relayRes.json();
                    if (freshData.success && freshData.data.sessionStatus === 'Active') {
                        routeStudent(sessionUser);
                        return;
                    }
                }
                localStorage.removeItem('olympiad_active_session');
                activeOlyStr = null; // Update local variable
            } catch (err) {
                console.error("Olympiad background verification relay failed", err);
            }
        }

        // 3. If multiple ERP accounts are saved and nobody is currently active
        if (savedVault.length > 0 && !activeStudentStr && !activeOlyStr) {
            setVaultAccounts(savedVault);
            setShowSelector(true);
            waitForStyles();
            return;
        }

        // 3B. If no ERP accounts exist, but OLYMPIAD vault accounts exist
        if (savedVault.length === 0 && savedOlyVault.length > 0 && !activeStudentStr && !activeOlyStr) {
            setVaultAccounts(savedOlyVault);
            setShowSelector(true);
            waitForStyles();
            return;
        }

        // 4. Single Account with Fingerprint (Strictly ERP only)
        if (isBioEnabled && isBioSupported && activeStudentStr) {
            waitForStyles();
            setTimeout(() => handleBiometricLogin(), 800); 
        } 
        // 5. Account is already actively logged in (This handles normal auto-login)
        else if (activeStudentStr || activeOlyStr) {
            // FIX: Don't blindly redirect. Parse the session and use your Smart Router.
            const sessionUser = activeOlyStr ? JSON.parse(activeOlyStr) : JSON.parse(activeStudentStr);
            routeStudent(sessionUser);
        }
        // 6. First time ever opening the app (or forced login with empty vaults)
        else {
            waitForStyles();
        }
    };

    initApp();
  }, []);

  const executeLogin = async (regId, pass) => {
      setLoading(true);
      try {
          const response = await fetch('https://cfac.in/api/student/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ registration_no: regId, password: pass })
          });
          
          const contentType = response.headers.get("content-type");
          if (!contentType || !contentType.includes("application/json")) {
             const errorText = await response.text();
             alert("Server Error Details:\n\n" + errorText.substring(0, 150) + "...");
             setLoading(false);
             return;
          }

          const data = await response.json();
          
          if (response.ok) {
              try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
              
              const isOlyTrack = data.student.enrollment_type === 'Solo' || data.student.enrollment_type === 'School_Olympiad_Only';

              // --- CORE VAULT SAVING LOGIC (Quarantined Universes) ---
              if (isOlyTrack) {
                  let olyVault = JSON.parse(localStorage.getItem('olympiad_vault') || '[]');
                  olyVault = olyVault.filter(acc => (acc.registration_no || acc.registration_id) !== (data.student.registration_no || data.student.registration_id));
                  olyVault.unshift(data.student);
                  if (olyVault.length > 3) olyVault.pop();
                  localStorage.setItem('olympiad_vault', JSON.stringify(olyVault));
                  localStorage.setItem('olympiad_active_session', JSON.stringify(data.student));
              } else {
                  let vault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
                  vault = vault.filter(acc => acc.registration_no !== data.student.registration_no);
                  vault.unshift(data.student);
                  if (vault.length > 3) vault.pop(); 
                  localStorage.setItem('cfac_vault', JSON.stringify(vault));
              }
              // -------------------------------
              
              const isBioSetup = localStorage.getItem('cfac_bio_enabled');
              // 🚨 BIOMETRIC LOCKDOWN: Suppress fingerprint modal entirely for Olympiad tracks
              if (bioAvailable && !isBioSetup && !isOlyTrack) {
                  setTempStudentData(data.student);
                  setShowBioSetup(true);
                  setLoading(false);
              } else {
                  // --- FIX: Use the Smart Router here ---
                  routeStudent(data.student);
              }
          } else {
              try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
              alert('❌ ' + data.error);
              setLoading(false);
          }
      } catch (err) {
          alert('Connection Error: ' + err.message);
          setLoading(false);
      }
  };

  const handleLogin = (e) => {
      e.preventDefault();
      executeLogin(regNumber, password);
  };

  const handleBiometricLogin = async () => {
      try {
          try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
          await NativeBiometric.verifyIdentity({ reason: "Log in to My CFAC App", title: "My CFAC Login" });
          const credentials = await NativeBiometric.getCredentials({ server: "cfac.in" });
          executeLogin(credentials.username, credentials.password);
      } catch (e) {
          localStorage.removeItem('cfac_bio_enabled');
          setFormReady(true);
      }
  };

  const confirmBioSetup = async () => {
      try {
          try { await NativeBiometric.deleteCredentials({ server: "cfac.in" }); } catch(e){}
          await NativeBiometric.setCredentials({ username: regNumber, password: password, server: "cfac.in" });
          localStorage.setItem('cfac_bio_enabled', 'true');
          try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
      } catch (e) { }
      // --- FIX: Use the Smart Router here too ---
      routeStudent(tempStudentData);
  };

  const skipBioSetup = () => {
      // --- FIX: Use the Smart Router here too ---
      routeStudent(tempStudentData);
  };

  const handleVerifyIdentity = (e) => {
    e.preventDefault();
    setResetStep(2); 
  };

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/login/portal-login page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StudentLogin() {
  const [regNumber, setRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [liveNotices, setLiveNotices] = useState([]);
  
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetRegNumber, setResetRegNumber] = useState('');
  const [resetDob, setResetDob] = useState('');

  // Fetch Live Notices for the Premium Ticker
  useEffect(() => {
    fetch('https://cfac.in/api/notices')
      .then(res => res.json())
      .then(data => setLiveNotices(data.slice(0, 3)))
      .catch(() => {});
  }, []);

  // Updated Splash Screen State for Cinematic Fade
  const [showSplash, setShowSplash] = useState(true);
  const [splashOpacity, setSplashOpacity] = useState(1);

  useEffect(() => {
    // Hide the custom splash screen after 3.5 seconds with a cinematic fade out
    const fadeTimer = setTimeout(() => setSplashOpacity(0), 2800);
    const removeTimer = setTimeout(() => setShowSplash(false), 3500);
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/notices/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StudentNoticeBoard() {
  const [notices, setNotices] = useState([]);
  const [schoolName, setSchoolName] = useState('Your School');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          fetchNotices(parsed.school_code);
      } else { setLoading(false); }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchNotices = async (schoolCode) => {
      try {
          const res = await fetch(`https://cfac.in/api/notices/school/${schoolCode}?audience=Students`);
          if (res.ok) setNotices(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/notices/page -notice.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentNoticeBoard() {
  const { t } = useTranslation();
  const [notices, setNotices] = useState([]);
  const [schoolName, setSchoolName] = useState(t('your_school_default'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          fetchNotices(parsed.school_code);
      } else { setLoading(false); }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchNotices = async (schoolCode) => {
      try {
          const res = await fetch(`https://cfac.in/api/notices/school/${schoolCode}?audience=Students`);
          if (res.ok) setNotices(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/notices/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentNoticeBoard() {
  const { t } = useTranslation();
  const [notices, setNotices] = useState([]);
  const [schoolName, setSchoolName] = useState(t('your_school_default'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      const stored = localStorage.getItem('cfac_student');
      if (stored) {
          const parsed = JSON.parse(stored);
          fetchSchoolName(parsed.school_code);
          fetchNotices(parsed.school_code);
      } else { setLoading(false); }
  }, []);

  const fetchSchoolName = async (code) => {
      try {
          const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchNotices = async (schoolCode) => {
      try {
          const res = await fetch(`https://cfac.in/api/notices/school/${schoolCode}?audience=Students`);
          if (res.ok) setNotices(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/profile/page - Copy (2).js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function MyProfile() {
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
        const res = await fetch('https://cfac.in/api/students');
        const allStudents = await res.json();
        const me = allStudents.find(s => s.registration_no === registration_no);
        
        // Attach the live features config from localStorage
        if (me) {
            me.features_config = parsedStored.features_config || {};
            setStudentData(me);

            // Fetch Timeline if enabled
            if (me.features_config?.student_registry?.student_timeline !== false) {
                const timeRes = await fetch(`https://cfac.in/api/student/timeline/${registration_no}`);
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
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/profile/page - Copy.js
--------------------------------------------------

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
        const res = await fetch('https://cfac.in/api/students');
        const allStudents = await res.json();
        const me = allStudents.find(s => s.registration_no === registration_no);
        
        // Attach the live features config from localStorage
        if (me) {
            me.features_config = parsedStored.features_config || {};
            setStudentData(me);

            // Fetch Timeline if enabled
            if (me.features_config?.student_registry?.student_timeline !== false) {
                const timeRes = await fetch(`https://cfac.in/api/student/timeline/${registration_no}`);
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

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/profile/page.js
--------------------------------------------------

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
        const res = await fetch('https://cfac.in/api/students');
        const allStudents = await res.json();
        const me = allStudents.find(s => s.registration_no === registration_no);
        
        // Attach the LIVE features config directly from the database
        if (me) {
            try {
                // Fetch live school data to bypass stale localStorage
                const schoolRes = await fetch('https://cfac.in/api/schools');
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
                const timeRes = await fetch(`https://cfac.in/api/student/timeline/${registration_no}`);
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
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/student-layout page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter, usePathname } from 'next/navigation';
import { SplashScreen } from '@capacitor/splash-screen';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import AppTour from './AppTour';
import { 
  FiHome, FiUser, FiBook, FiBookOpen, FiCreditCard, FiDownloadCloud, 
  FiBell, FiFileText, FiCalendar, FiImage, FiAward, FiGlobe, FiMenu, 
  FiX, FiLogOut, FiLock, FiMail, FiInfo, FiChevronDown, FiAlertCircle,
  FiBriefcase, FiStar, FiFacebook, FiInstagram, FiPlayCircle
} from 'react-icons/fi';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NavigationBar } from '@capgo/capacitor-navigation-bar';

export default function PortalLayout({ children }) {
  const { t, i18n } = useTranslation();
  const router = useRouter(); // <--- ADD THIS
  const pathname = usePathname(); // <--- ADD THIS
  
  const [studentData, setStudentData] = useState(null);
  const [firstName, setFirstName] = useState(t('student_default_name', 'Student'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [schoolFeatures, setSchoolFeatures] = useState({});
  const [enableTransitions, setEnableTransitions] = useState(false);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  const [pushHistory, setPushHistory] = useState([]);
  
  // ==========================================
  // LANGUAGE SWITCHER STATES & LOGIC
  // ==========================================
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);

  const languages = [
    { code: 'en', label: t('lang_english'), native: 'English', flag: '🇮🇳' },
    { code: 'bn', label: t('lang_bengali'), native: 'বাংলা', flag: '🇮🇳' },
    { code: 'hi', label: t('lang_hindi'), native: 'हिन्दी', flag: '🇮🇳' },
    { code: 'gu', label: t('lang_gujarati'), native: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'mr', label: t('lang_marathi'), native: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', label: t('lang_tamil'), native: 'தமிழ்', flag: '🇮🇳' },
    { code: 'tl', label: t('lang_telugu'), native: 'తెలుగు', flag: '🇮🇳' },
    { code: 'kn', label: t('lang_kannada'), native: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'ml', label: t('lang_malayalam'), native: 'മലയാളം', flag: '🇮🇳' },
    { code: 'pn', label: t('lang_punjabi'), native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'od', label: t('lang_odia'), native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
    { code: 'asm', label: t('lang_assamese'), native: 'অসমীয়া', flag: '🇮🇳' }
  ];

  const handleLanguageSelect = (langCode) => {
    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
    if (langCode === 'en') {
      i18n.changeLanguage('en');
      setCurrentLang('en');
      localStorage.setItem('cfac_language', 'en');
      setIsLangMenuOpen(false);
    } else {
      setPendingLang(langCode);
      setShowDisclaimer(true);
      setIsLangMenuOpen(false);
    }
  };

  const confirmLanguageSwitch = () => {
    try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
    i18n.changeLanguage(pendingLang);
    setCurrentLang(pendingLang);
    localStorage.setItem('cfac_language', pendingLang);
    setShowDisclaimer(false);
  };
  // ==========================================

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passForm, setPassForm] = useState({ dob: '', newPassword: '', confirmPassword: '' });
  const [passStatus, setPassStatus] = useState({ loading: false, error: '', success: '' });

  const [pageAnimation, setPageAnimation] = useState('app-page-enter');

  useEffect(() => {
    const savedLang = localStorage.getItem('cfac_language');
    if (savedLang) {
      setCurrentLang(savedLang);
      i18n.changeLanguage(savedLang);
    }
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(meta);

    // ==========================================
    // CAPACITOR NATIVE PLUGINS INJECTION
    // ==========================================
    try {
        NavigationBar.setColor({ color: '#ffffff', darkButtons: true }).catch(() => {});
        
        // Hide the native splash screen smoothly now that React is ready!
        SplashScreen.hide().catch(() => {});
    } catch (e) {
        console.warn('Capacitor initialization skipped (likely in browser).');
    }

    setMounted(true);
    
    const storedStudent = localStorage.getItem('cfac_student');
    if (!storedStudent && pathname !== '/portal/login') { // <-- Changed to pathname
      router.push('/portal/login'); // <-- Upgraded to smooth router push!
      return;
    }
    
    if (storedStudent) {
      const parsed = JSON.parse(storedStudent);
      fetchFullProfile(parsed.registration_no);
      fetchNotifications(parsed.registration_no);
      fetchLiveFeatures(parsed.school_code);
    }

    const transitionTimer = setTimeout(() => setEnableTransitions(true), 150);
	const syncPushes = () => setPushHistory(JSON.parse(localStorage.getItem('cfac_pushes') || '[]'));
    syncPushes();
    window.addEventListener('cfac_push_received', syncPushes);
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/syllabus/page - Copy.jsx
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
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, 
    FaImages, FaObjectGroup, FaUserFriends, 
    FaChevronDown, FaChevronUp, FaBullseye, FaChartLine, FaClipboardCheck, FaPenSquare,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle 
} from 'react-icons/fa';

// 20 Academic-Friendly Native App Themes
const appThemes = [
    { bg: "from-blue-600 via-blue-800 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600" },
    { bg: "from-emerald-500 via-teal-700 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600" },
    { bg: "from-rose-500 via-rose-700 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600" },
    { bg: "from-amber-500 via-orange-600 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-100 text-amber-600" },
    { bg: "from-purple-600 via-purple-800 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-100 text-purple-600" },
    { bg: "from-cyan-600 via-cyan-700 to-blue-900", badge: "bg-cyan-400/20 text-cyan-100 border-cyan-400/30", icon: "bg-cyan-100 text-cyan-600" },
    { bg: "from-pink-500 via-pink-700 to-rose-900", badge: "bg-pink-400/20 text-pink-100 border-pink-400/30", icon: "bg-pink-100 text-pink-600" },
    { bg: "from-violet-500 via-violet-700 to-purple-900", badge: "bg-violet-400/20 text-violet-100 border-violet-400/30", icon: "bg-violet-100 text-violet-600" },
    { bg: "from-teal-500 via-teal-600 to-emerald-900", badge: "bg-teal-400/20 text-teal-100 border-teal-400/30", icon: "bg-teal-100 text-teal-600" },
    { bg: "from-orange-500 via-red-600 to-red-900", badge: "bg-orange-400/20 text-orange-100 border-orange-400/30", icon: "bg-orange-100 text-orange-600" },
    { bg: "from-sky-500 via-indigo-600 to-indigo-900", badge: "bg-sky-400/20 text-sky-100 border-sky-400/30", icon: "bg-sky-100 text-sky-600" },
    { bg: "from-fuchsia-500 via-fuchsia-700 to-pink-900", badge: "bg-fuchsia-400/20 text-fuchsia-100 border-fuchsia-400/30", icon: "bg-fuchsia-100 text-fuchsia-600" },
    { bg: "from-lime-600 via-green-700 to-emerald-900", badge: "bg-lime-400/20 text-lime-100 border-lime-400/30", icon: "bg-lime-100 text-lime-600" },
    { bg: "from-red-600 via-rose-700 to-rose-900", badge: "bg-red-400/20 text-red-100 border-red-400/30", icon: "bg-red-100 text-red-600" },
    { bg: "from-indigo-500 via-indigo-700 to-violet-900", badge: "bg-indigo-400/20 text-indigo-100 border-indigo-400/30", icon: "bg-indigo-100 text-indigo-600" },
    { bg: "from-slate-600 via-slate-700 to-slate-900", badge: "bg-slate-400/20 text-slate-100 border-slate-400/30", icon: "bg-slate-100 text-slate-600" },
    { bg: "from-stone-500 via-stone-700 to-stone-900", badge: "bg-stone-400/20 text-stone-100 border-stone-400/30", icon: "bg-stone-100 text-stone-600" },
    { bg: "from-blue-500 via-cyan-600 to-cyan-800", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600" },
    { bg: "from-rose-400 via-orange-500 to-orange-800", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600" },
    { bg: "from-emerald-600 via-emerald-800 to-stone-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600" }
];

// Utility to safely parse JSON if the API returns it as a string
const safeParse = (data) => {
    if (!data) return null;
    if (typeof data === 'string') {
        try { return JSON.parse(data); } catch (e) { return null; }
    }
    return data;
};

export default function InteractiveSyllabus() {
    const [syllabus, setSyllabus] = useState(null);
    const [isDiplomaCourse, setIsDiplomaCourse] = useState(false);
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [theme, setTheme] = useState(appThemes[0]);

    const iconMap = {
        FaAdjust: <FaAdjust />, FaAppleAlt: <FaAppleAlt />, FaBook: <FaBook />, 
        FaBookOpen: <FaBookOpen />, FaBrain: <FaBrain />, FaCube: <FaCube />, 
        FaCut: <FaCut />, FaDraftingCompass: <FaDraftingCompass />, FaEye: <FaEye />, 
        FaFeatherAlt: <FaFeatherAlt />, FaFillDrip: <FaFillDrip />, FaFont: <FaFont />, 
        FaGraduationCap: <FaGraduationCap />, FaHands: <FaHands />, 
        FaHandsHelping: <FaHandsHelping />, FaHeart: <FaHeart />, FaLandmark: <FaLandmark />, 
        FaLeaf: <FaLeaf />, FaLightbulb: <FaLightbulb />, FaMountain: <FaMountain />, 
        FaPaintBrush: <FaPaintBrush />, FaPalette: <FaPalette />, FaPaw: <FaPaw />, 
        FaPencilAlt: <FaPencilAlt />, FaPencilRuler: <FaPencilRuler />, 
        FaPenFancy: <FaPenFancy />, FaPenNib: <FaPenNib />, FaPortrait: <FaPortrait />, 
        FaRecycle: <FaRecycle />, FaRedo: <FaRedo />, FaRoute: <FaRoute />, 
        FaSearch: <FaSearch />, FaSearchPlus: <FaSearchPlus />, FaShapes: <FaShapes />, 
        FaSprayCan: <FaSprayCan />, FaTheaterMasks: <FaTheaterMasks />, FaTint: <FaTint />, 
        FaTree: <FaTree />, FaUser: <FaUser />, FaUserCircle: <FaUserCircle />, 
        FaUserPlus: <FaUserPlus />, FaUsers: <FaUsers />, FaWater: <FaWater />,
        FaCamera: <FaCamera />, FaCubes: <FaCubes />, FaFeather: <FaFeather />,
        FaFileSignature: <FaFileSignature />, FaGlobe: <FaGlobe />, FaHammer: <FaHammer />,
        FaImages: <FaImages />, FaObjectGroup: <FaObjectGroup />, FaUserFriends: <FaUserFriends />
    };

    useEffect(() => {
        const fetchSyllabus = async () => {
            const storedStudent = localStorage.getItem('cfac_student');
            if (!storedStudent) return;
            const parsed = JSON.parse(storedStudent);

            try {
                const res = await fetch(`https://cfac.in/api/student/syllabus/${parsed.registration_no}`);
                const data = await res.json();
                
                if (res.ok) {
                    const parsedData = {
                        ...data,
                        topics: safeParse(data.topics_json) || data.topics || [],
                        exams: safeParse(data.exams_json) || data.exams || [],
                        meta: safeParse(data.meta_json) || data.meta || {},
                        objectives: safeParse(data.objectives_json) || data.objectives || [],
                        outcomes: safeParse(data.outcomes_json) || data.outcomes || []
                    };
                    
                    setSyllabus(parsedData);
                    
                    // ========================================================
                    // STRICT DIPLOMA LIST LOGIC 
                    // Add new diploma course database names inside this bracket
                    // ========================================================
                    const diplomaCoursesList = [
                        "DADP I",
                        "DADP II",
                        "DADP III",
                        "DADP IV"
                    ];

                    // Check if the current course is exactly inside the list above
                    const currentCourseDbName = parsedData.course_name.trim().toUpperCase();
                    const isDiploma = diplomaCoursesList.some(course => course.toUpperCase() === currentCourseDbName);
                    
                    setIsDiplomaCourse(isDiploma);
                    // ========================================================
                    
                    const courseList = [
                        "Beginner I", "Beginner-II", "Primary I", "Primary II", "Primary III", 
                        "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "6th Year", "7th Year", 
                        "FAD I", "FAD II", "FAD III", "FAD IV", "ACCDC I", "ACCDC II", "DDP I", "DDP II"
                    ];

                    let themeIndex = courseList.indexOf(data.course_name);
                    if (themeIndex === -1) themeIndex = 0; 
                    setTheme(appThemes[themeIndex]);

                } else {
                    setError(data.error);
                }
            } catch (e) {
                setError(t('fetch_error', "Failed to connect to the curriculum server."));
            } finally {
                setIsLoading(false);
            }
        };
        fetchSyllabus();
    }, [t]);

    const secureProps = {
        onContextMenu: (e) => e.preventDefault(),
        onDragStart: (e) => e.preventDefault(),
        style: { 
            WebkitTouchCallout: 'none', 
            WebkitUserSelect: 'none', 
            userSelect: 'none' 
        }
    };

    if (isLoading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/portal/syllabus/page.jsx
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
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, 
    FaImages, FaObjectGroup, FaUserFriends, 
    FaChevronDown, FaChevronUp, FaBullseye, FaChartLine, FaClipboardCheck, FaPenSquare,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaMusic, FaMicrophone 
} from 'react-icons/fa';

// 20 Academic-Friendly Native App Themes
const appThemes = [
    { bg: "from-blue-600 via-blue-800 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600" },
    { bg: "from-emerald-500 via-teal-700 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600" },
    { bg: "from-rose-500 via-rose-700 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600" },
    { bg: "from-amber-500 via-orange-600 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-100 text-amber-600" },
    { bg: "from-purple-600 via-purple-800 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-100 text-purple-600" },
    { bg: "from-cyan-600 via-cyan-700 to-blue-900", badge: "bg-cyan-400/20 text-cyan-100 border-cyan-400/30", icon: "bg-cyan-100 text-cyan-600" },
    { bg: "from-pink-500 via-pink-700 to-rose-900", badge: "bg-pink-400/20 text-pink-100 border-pink-400/30", icon: "bg-pink-100 text-pink-600" },
    { bg: "from-violet-500 via-violet-700 to-purple-900", badge: "bg-violet-400/20 text-violet-100 border-violet-400/30", icon: "bg-violet-100 text-violet-600" },
    { bg: "from-teal-500 via-teal-600 to-emerald-900", badge: "bg-teal-400/20 text-teal-100 border-teal-400/30", icon: "bg-teal-100 text-teal-600" },
    { bg: "from-orange-500 via-red-600 to-red-900", badge: "bg-orange-400/20 text-orange-100 border-orange-400/30", icon: "bg-orange-100 text-orange-600" },
    { bg: "from-sky-500 via-indigo-600 to-indigo-900", badge: "bg-sky-400/20 text-sky-100 border-sky-400/30", icon: "bg-sky-100 text-sky-600" },
    { bg: "from-fuchsia-500 via-fuchsia-700 to-pink-900", badge: "bg-fuchsia-400/20 text-fuchsia-100 border-fuchsia-400/30", icon: "bg-fuchsia-100 text-fuchsia-600" },
    { bg: "from-lime-600 via-green-700 to-emerald-900", badge: "bg-lime-400/20 text-lime-100 border-lime-400/30", icon: "bg-lime-100 text-lime-600" },
    { bg: "from-red-600 via-rose-700 to-rose-900", badge: "bg-red-400/20 text-red-100 border-red-400/30", icon: "bg-red-100 text-red-600" },
    { bg: "from-indigo-500 via-indigo-700 to-violet-900", badge: "bg-indigo-400/20 text-indigo-100 border-indigo-400/30", icon: "bg-indigo-100 text-indigo-600" },
    { bg: "from-slate-600 via-slate-700 to-slate-900", badge: "bg-slate-400/20 text-slate-100 border-slate-400/30", icon: "bg-slate-100 text-slate-600" },
    { bg: "from-stone-500 via-stone-700 to-stone-900", badge: "bg-stone-400/20 text-stone-100 border-stone-400/30", icon: "bg-stone-100 text-stone-600" },
    { bg: "from-blue-500 via-cyan-600 to-cyan-800", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600" },
    { bg: "from-rose-400 via-orange-500 to-orange-800", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600" },
    { bg: "from-emerald-600 via-emerald-800 to-stone-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600" }
];

// Performing Arts Dynamic Themes
const paThemes = [
    { bgGrad: "from-slate-900 via-indigo-950 to-slate-900", badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30", iconBox: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30", moduleNum: "bg-indigo-50 text-indigo-600 border-indigo-100", headingIcon: "text-indigo-600", stageText: "text-indigo-300", marksBadge: "text-indigo-700 bg-indigo-50 border-indigo-200", hoverBorder: "hover:border-indigo-300" },
    { bgGrad: "from-slate-900 via-rose-950 to-slate-900", badge: "bg-rose-500/20 text-rose-200 border-rose-400/30", iconBox: "bg-rose-500/20 text-rose-300 border-rose-400/30", moduleNum: "bg-rose-50 text-rose-600 border-rose-100", headingIcon: "text-rose-600", stageText: "text-rose-300", marksBadge: "text-rose-700 bg-rose-50 border-rose-200", hoverBorder: "hover:border-rose-300" },
    { bgGrad: "from-slate-900 via-emerald-950 to-slate-900", badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30", iconBox: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30", moduleNum: "bg-emerald-50 text-emerald-600 border-emerald-100", headingIcon: "text-emerald-600", stageText: "text-emerald-300", marksBadge: "text-emerald-700 bg-emerald-50 border-emerald-200", hoverBorder: "hover:border-emerald-300" },
    { bgGrad: "from-slate-900 via-amber-950 to-slate-900", badge: "bg-amber-500/20 text-amber-200 border-amber-400/30", iconBox: "bg-amber-500/20 text-amber-300 border-amber-400/30", moduleNum: "bg-amber-50 text-amber-600 border-amber-100", headingIcon: "text-amber-600", stageText: "text-amber-300", marksBadge: "text-amber-700 bg-amber-50 border-amber-200", hoverBorder: "hover:border-amber-300" },
    { bgGrad: "from-slate-900 via-cyan-950 to-slate-900", badge: "bg-cyan-500/20 text-cyan-200 border-cyan-400/30", iconBox: "bg-cyan-500/20 text-cyan-300 border-cyan-400/30", moduleNum: "bg-cyan-50 text-cyan-600 border-cyan-100", headingIcon: "text-cyan-600", stageText: "text-cyan-300", marksBadge: "text-cyan-700 bg-cyan-50 border-cyan-200", hoverBorder: "hover:border-cyan-300" }
];

// Utility to safely parse JSON if the API returns it as a string
const safeParse = (data) => {
    if (!data) return null;
    if (typeof data === 'string') {
        try { return JSON.parse(data); } catch (e) { return null; }
    }
    return data;
};

export default function InteractiveSyllabus() {
    const [syllabus, setSyllabus] = useState(null);
    const [isDiplomaCourse, setIsDiplomaCourse] = useState(false);
    const { t } = useTranslation();
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    
    const [theme, setTheme] = useState(appThemes[0]);
    const [paTheme, setPaTheme] = useState(paThemes[0]);

    const iconMap = {
        FaAdjust: <FaAdjust />, FaAppleAlt: <FaAppleAlt />, FaBook: <FaBook />, 
        FaBookOpen: <FaBookOpen />, FaBrain: <FaBrain />, FaCube: <FaCube />, 
        FaCut: <FaCut />, FaDraftingCompass: <FaDraftingCompass />, FaEye: <FaEye />, 
        FaFeatherAlt: <FaFeatherAlt />, FaFillDrip: <FaFillDrip />, FaFont: <FaFont />, 
        FaGraduationCap: <FaGraduationCap />, FaHands: <FaHands />, 
        FaHandsHelping: <FaHandsHelping />, FaHeart: <FaHeart />, FaLandmark: <FaLandmark />, 
        FaLeaf: <FaLeaf />, FaLightbulb: <FaLightbulb />, FaMountain: <FaMountain />, 
        FaPaintBrush: <FaPaintBrush />, FaPalette: <FaPalette />, FaPaw: <FaPaw />, 
        FaPencilAlt: <FaPencilAlt />, FaPencilRuler: <FaPencilRuler />, 
        FaPenFancy: <FaPenFancy />, FaPenNib: <FaPenNib />, FaPortrait: <FaPortrait />, 
        FaRecycle: <FaRecycle />, FaRedo: <FaRedo />, FaRoute: <FaRoute />, 
        FaSearch: <FaSearch />, FaSearchPlus: <FaSearchPlus />, FaShapes: <FaShapes />, 
        FaSprayCan: <FaSprayCan />, FaTheaterMasks: <FaTheaterMasks />, FaTint: <FaTint />, 
        FaTree: <FaTree />, FaUser: <FaUser />, FaUserCircle: <FaUserCircle />, 
        FaUserPlus: <FaUserPlus />, FaUsers: <FaUsers />, FaWater: <FaWater />,
        FaCamera: <FaCamera />, FaCubes: <FaCubes />, FaFeather: <FaFeather />,
        FaFileSignature: <FaFileSignature />, FaGlobe: <FaGlobe />, FaHammer: <FaHammer />,
        FaImages: <FaImages />, FaObjectGroup: <FaObjectGroup />, FaUserFriends: <FaUserFriends />,
        FaMusic: <FaMusic />, FaMicrophone: <FaMicrophone />
    };

    const getStreamName = (item) => {
        return item?.stream && item.stream.trim() !== '' ? item.stream.trim() : 'General';
    };

    useEffect(() => {
        const fetchSyllabus = async () => {
            const storedStudent = localStorage.getItem('cfac_student');
            if (!storedStudent) return;
            const parsed = JSON.parse(storedStudent);

            try {
                const res = await fetch(`https://cfac.in/api/student/syllabus/${parsed.registration_no}`);
                const data = await res.json();
                
                if (res.ok) {
                    const parsedData = {
                        ...data,
                        topics: safeParse(data.topics_json) || data.topics || [],
                        exams: safeParse(data.exams_json) || data.exams || [],
                        meta: safeParse(data.meta_json) || data.meta || {},
                        objectives: safeParse(data.objectives_json) || data.objectives || [],
                        outcomes: safeParse(data.outcomes_json) || data.outcomes || []
                    };
                    
                    setSyllabus(parsedData);
                    
                    // ========================================================
                    // STRICT DIPLOMA LIST LOGIC 
                    // ========================================================
                    const diplomaCoursesList = [
                        "DADP I", "DADP II", "DADP III", "DADP IV"
                    ];
                    const currentCourseDbName = parsedData.course_name.trim().toUpperCase();
                    const isDiploma = diplomaCoursesList.some(course => course.toUpperCase() === currentCourseDbName);
                    setIsDiplomaCourse(isDiploma);
                    // ========================================================
                    
                    // Theme Calculation for Standard Art & Craft
                    const courseList = [
                        "Beginner I", "Beginner-II", "Primary I", "Primary II", "Primary III", 
                        "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "6th Year", "7th Year", 
                        "FAD I", "FAD II", "FAD III", "FAD IV", "ACCDC I", "ACCDC II", "DDP I", "DDP II"
                    ];
                    let themeIndex = courseList.indexOf(data.course_name);
                    if (themeIndex === -1) themeIndex = 0; 
                    setTheme(appThemes[themeIndex % appThemes.length]);

                    // Dynamic Hash Theme Calculation for Performing Arts
                    const strForHash = (getStreamName(parsedData) || "") + (parsedData.course_name || "");
                    let hash = 0;
                    for (let i = 0; i < strForHash.length; i++) hash = strForHash.charCodeAt(i) + ((hash << 5) - hash);
                    setPaTheme(paThemes[Math.abs(hash) % paThemes.length]);

                } else {
                    setError(data.error);
                }
            } catch (e) {
                setError(t('fetch_error', "Failed to connect to the curriculum server."));
            } finally {
                setIsLoading(false);
            }
        };
        fetchSyllabus();
    }, [t]);

    const currentIsArtAndCraft = useMemo(() => {
        if (!syllabus) return true;
        const str = getStreamName(syllabus).toLowerCase();
        return str.includes("art") || str.includes("craft") || str.includes("fine") || str.includes("general");
    }, [syllabus]);

    const secureProps = {
        onContextMenu: (e) => e.preventDefault(),
        onDragStart: (e) => e.preventDefault(),
        style: { 
            WebkitTouchCallout: 'none', 
            WebkitUserSelect: 'none', 
            userSelect: 'none' 
        }
    };

    if (isLoading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}

