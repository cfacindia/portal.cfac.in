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
          const res = await fetch(`http://localhost:5000/api/schools/code/${code}`);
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
              const studRes = await fetch('http://localhost:5000/api/students');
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
          const url = `http://localhost:5000/api/downloads/student?school_code=${parsed.school_code}&stream=${encodeURIComponent(myStream)}&course=${encodeURIComponent(myCourse)}&audience=Students`;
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

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-bold animate-pulse text-lg">{t('loading_study_materials')}</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-12 font-sans">
      
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="relative z-10">
              <h2 className="text-3xl font-black tracking-tight">{t('resource_download_center')}</h2>
              <p className="text-blue-200 mt-2 font-medium text-lg">{t('access_specific_materials')}</p>
          </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {files.length === 0 ? (
              <div className="col-span-full bg-white rounded-3xl p-16 text-center border border-gray-100 shadow-sm">
                  <div className="text-5xl mb-4">📂</div>
                  <h3 className="text-2xl font-bold text-gray-800">{t('no_resources_available')}</h3>
                  <p className="text-gray-500 mt-2">{t('no_documents_uploaded')}</p>
              </div>
          ) : files.map(file => {
              const downloadUrl = `http://localhost:5000/api${file.file_path}`;
              
              // =========================================================================
              // THE MAGIC TWEAK: Checks for "School" (Ghostwrite) OR the real school name
              // =========================================================================
              const isLocal = file.publisher === 'School' || file.publisher === schoolName;
              const publisherText = isLocal ? schoolName : (file.publisher || t('cfac_new_delhi'));
              const publisherIcon = isLocal ? '🏫' : '🏛️';
              
              let tCourses = ['ALL'];
              try { tCourses = JSON.parse(file.target_course); } catch(e){}
              const isSpecific = !tCourses.includes('ALL');

              return (
                  <div key={file.id} className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 flex flex-col h-full group hover:-translate-y-1">
                      
                      <div className="flex items-start justify-between mb-5">
                          <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
                              {file.file_name.toLowerCase().includes('.pdf') ? '📕' : '📄'}
                          </div>
                          <div className="flex flex-col items-end gap-1">
                              <span className="text-[10px] font-black text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg uppercase tracking-widest border border-gray-100">{file.category}</span>
                              {isSpecific && <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded uppercase tracking-widest border border-emerald-100">🎯 {t('course_specific')}</span>}
                          </div>
                      </div>
                      
                      <div className="flex-1">
                          <h3 className="text-xl font-bold text-gray-900 leading-tight mb-3">{file.title}</h3>
                          
                          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black text-slate-500 tracking-wider uppercase mb-2 shadow-sm">
                              <span className="text-sm">{publisherIcon}</span> {t('published_by')} <span className="text-slate-800">{publisherText}</span>
                          </div>
                      </div>

                      <div className="pt-6 mt-4 border-t border-gray-50">
                          <a href={downloadUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 w-full bg-gray-900 hover:bg-black text-white font-bold py-4 rounded-xl shadow-md transition-colors text-sm">
                              <span className="text-lg">⬇</span> {t('download_file')}
                          </a>
                      </div>
                  </div>
              );
          })}
      </div>
    </div>
  );
}