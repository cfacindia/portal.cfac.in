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
          const res = await fetch(`http://localhost:5000/api/schools/code/${code}`);
          if (res.ok) { const data = await res.json(); setSchoolName(data.name); }
      } catch (e) {}
  };

  const fetchEvents = async (schoolCode) => {
      try {
          const res = await fetch(`http://localhost:5000/api/events/school/${schoolCode}`);
          if (res.ok) setEvents(await res.json());
      } catch (err) {} finally { setLoading(false); }
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-bold animate-pulse text-lg">{t('loading_latest_events')}</div>;

  const today = new Date(new Date().setHours(0,0,0,0));
  const activeEvents = events.filter(e => new Date(e.end_date) >= today && e.status !== 'Completed');
  const pastEvents = events.filter(e => new Date(e.end_date) < today || e.status === 'Completed');

  const EventCard = ({ event, isArchived }) => {
      const imgUrl = event.image_url ? `http://localhost:5000/api${event.image_url}` : null;
      const sDate = new Date(event.start_date);
      
      // =========================================================================
      // THE MAGIC TWEAK: Recognizes BOTH the Ghostwriter "School" AND Real Name
      // =========================================================================
      const isLocal = event.publisher === 'School' || event.publisher === schoolName;
      const publisherText = isLocal ? schoolName : (event.publisher || t('cfac_new_delhi'));
      const publisherIcon = isLocal ? '🏫' : '🏛️';

      return (
          <div className={`bg-white rounded-3xl shadow-sm border border-gray-100 flex flex-col md:flex-row overflow-hidden transition-all hover:shadow-lg ${isArchived ? 'opacity-80' : ''}`}>
              {imgUrl ? (
                  <div className="w-full md:w-[320px] lg:w-[380px] flex-shrink-0 bg-gray-50 border-b md:border-b-0 md:border-r border-gray-100 relative flex flex-col justify-start">
                      <img src={imgUrl} alt={event.title} className={`w-full h-auto md:min-h-full md:object-cover md:object-top ${isArchived ? 'grayscale opacity-90' : ''}`} />
                  </div>
              ) : (
                  <div className="w-full md:w-[320px] lg:w-[380px] h-48 md:h-auto bg-blue-50 border-b md:border-b-0 md:border-r border-blue-100 flex items-center justify-center flex-shrink-0"><span className="text-5xl opacity-50">🗓️</span></div>
              )}

              <div className="p-6 md:p-8 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                      {/* DYNAMIC PUBLISHER BADGE */}
                      <span className="bg-slate-100 text-slate-700 text-[10px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest border border-slate-200 shadow-sm flex items-center gap-1.5">
                          <span>{publisherIcon}</span> {t('published_by_label')} {publisherText}
                      </span>
                      <div className="flex items-center gap-2 text-right">
                          <div className="text-right">
                              <p className={`text-[10px] font-bold uppercase tracking-widest ${isArchived ? 'text-gray-400' : 'text-red-500'}`}>{sDate.toLocaleDateString('en-IN', { month: 'short' })}</p>
                              <p className={`text-2xl font-black leading-none ${isArchived ? 'text-gray-500' : 'text-gray-900'}`}>{sDate.toLocaleDateString('en-IN', { day: '2-digit' })}</p>
                          </div>
                      </div>
                  </div>

                  <h3 className={`text-2xl lg:text-3xl font-black leading-tight mb-6 ${isArchived ? 'text-gray-600' : 'text-gray-900'}`}>{event.title}</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                      <div className="flex items-start gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100"><span className={`text-xl ${isArchived ? 'opacity-50' : ''}`}>📅</span><div><p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{t('duration_label')}</p><p className={`font-bold text-sm ${isArchived ? 'text-gray-500' : 'text-gray-800'}`}>{new Date(event.start_date).toLocaleDateString('en-IN', {day:'numeric', month:'short'})} - {new Date(event.end_date).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'})}</p></div></div>
                      <div className="flex items-start gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100"><span className={`text-xl ${isArchived ? 'opacity-50' : ''}`}>⏰</span><div><p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{t('timing_label')}</p><p className={`font-bold text-sm ${isArchived ? 'text-gray-500' : 'text-gray-800'}`}>{event.time}</p></div></div>
                      <div className="flex items-start gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100 sm:col-span-2"><span className={`text-xl ${isArchived ? 'opacity-50' : ''}`}>📍</span><div><p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{t('location_venue_label')}</p><p className={`font-bold text-sm ${isArchived ? 'text-gray-500' : 'text-gray-800'}`}>{event.venue}</p></div></div>
                  </div>
                  <div className="border-t border-gray-100 pt-6 mt-auto">
                      <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">{t('event_overview_label')}</h4>
                      <p className={`leading-relaxed whitespace-pre-wrap text-[14px] ${isArchived ? 'text-gray-500' : 'text-gray-700'}`}>{event.description}</p>
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-fade-in pb-12 font-sans">
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden"><div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div><div className="relative z-10"><h2 className="text-3xl font-black tracking-tight">{t('news_and_events_title')}</h2></div></div>
      {activeEvents.length > 0 && (<div className="space-y-6"><h3 className="text-lg font-black text-gray-900 uppercase tracking-widest flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></span> {t('upcoming_events_title')}</h3>{activeEvents.map(e => <EventCard key={e.id} event={e} isArchived={false} />)}</div>)}
      {pastEvents.length > 0 && (<div className="space-y-6"><h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">{t('past_completed_events_title')}</h3>{pastEvents.map(e => <EventCard key={e.id} event={e} isArchived={true} />)}</div>)}
    </div>
  );
}