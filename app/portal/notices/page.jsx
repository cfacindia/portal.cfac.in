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
          const res = await fetch(`http://localhost:5000/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchNotices = async (schoolCode) => {
      try {
          const res = await fetch(`http://localhost:5000/api/notices/school/${schoolCode}?audience=Students`);
          if (res.ok) setNotices(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-bold animate-pulse text-lg">{t('loading_notices')}</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-12 font-sans">
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="relative z-10">
              <h2 className="text-3xl font-black tracking-tight">{t('official_notice_board_title')}</h2>
              <p className="text-blue-200 mt-2 font-medium text-lg">{t('stay_updated_announcements_desc')}</p>
          </div>
      </div>

      <div className="space-y-6">
          {notices.map(notice => {
              let borderClass = "border-blue-500"; let bgIconClass = "bg-blue-50 text-blue-600"; let icon = "📢";
              if (notice.priority === 'Urgent') { borderClass = "border-red-500"; bgIconClass = "bg-red-50 text-red-600"; icon = "🚨"; } 
              else if (notice.priority === 'Important') { borderClass = "border-orange-500"; bgIconClass = "bg-orange-50 text-orange-600"; icon = "⭐"; }

              // =========================================================================
              // THE MAGIC TWEAK: Checks for "School" (Super Admin Ghostwrite) OR the real name (Local Admin)
              // =========================================================================
              const isLocal = notice.publisher === 'School' || notice.publisher === schoolName;
              
              const publisherText = isLocal ? schoolName : (notice.publisher || t('cfac_new_delhi_default'));
              const publisherIcon = isLocal ? '🏫' : '🏛️';

              return (
                  <div key={notice.id} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-gray-100 relative overflow-hidden transition-all hover:shadow-md">
                      <div className={`absolute top-0 left-0 w-1.5 h-full ${borderClass}`}></div>
                      <div className="flex flex-col md:flex-row md:items-start gap-5">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 ${bgIconClass}`}>{icon}</div>
                          <div className="flex-1 w-full">
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
                                  <div className="flex items-center gap-3">
                                      <h3 className="text-xl md:text-2xl font-black text-gray-900 leading-tight">{notice.title}</h3>
                                  </div>
                                  <span className="text-[11px] font-bold text-gray-500 bg-gray-50 px-3 py-1.5 rounded-lg uppercase tracking-widest border border-gray-100 w-max">
                                      {new Date(notice.created_at || notice.date_posted || new Date()).toLocaleDateString('en-IN', {day:'2-digit', month:'long', year:'numeric'})}
                                  </span>
                              </div>
                              <div className="text-gray-700 leading-relaxed whitespace-pre-wrap bg-gray-50/50 p-5 rounded-2xl border border-gray-50 text-[15px] mb-4">
                                  {notice.content}
                              </div>
                              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-black text-slate-600 tracking-wider uppercase shadow-sm">
                                  <span>{publisherIcon}</span> {t('published_by_label')} <span className="text-slate-800">{publisherText}</span>
                              </div>
                          </div>
                      </div>
                  </div>
              );
          })}
      </div>
    </div>
  );
}