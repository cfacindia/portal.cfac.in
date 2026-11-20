"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdEditCalendar, 
  MdOutlineAccessTime, 
  MdCheckCircle,
  MdClose,
  MdOutlineDomain,
  MdEventNote,
  MdDeleteOutline,
  MdHistory
} from 'react-icons/md';

export default function CenterSchedules() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [session, setSession] = useState('2026'); 
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeSchool, setActiveSchool] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
      exam_date: '',
      date_type: 'estimated', // Added Date Type
      start_time: '10:00',
      end_time: '13:00',
      reschedule_reason: '' 
  });

  useEffect(() => {
    fetchSchedules();
  }, [session]);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/exam-ops/schedules?session=${session}`);
      if (res.ok) setSchedules(await res.json());
    } catch (err) {
      console.error("Failed to load schedules", err);
    } finally {
      setLoading(false);
    }
  };

  const openScheduleModal = (school) => {
      setActiveSchool(school);
      setFormData({
          exam_date: school.exam_date ? school.exam_date.split('T')[0] : '',
          date_type: school.date_type || 'estimated', // Set existing or default to estimated
          start_time: school.start_time || '10:00',
          end_time: school.end_time || '13:00',
          reschedule_reason: ''
      });
      setIsModalOpen(true);
  };

  const handleSaveSchedule = async (e) => {
      e.preventDefault();
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      try {
          const res = await fetch('http://localhost:5000/api/exam-ops/schedules', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  school_code: activeSchool.code,
                  exam_session: session,
                  exam_date: formData.exam_date,
                  date_type: formData.date_type, // Send Date Type to Backend
                  start_time: formData.start_time,
                  end_time: formData.end_time,
                  reschedule_reason: formData.reschedule_reason,
                  previous_date: activeSchool.exam_date ? activeSchool.exam_date.split('T')[0] : null,
                  admin_name: currentUser.name || currentUser.full_name || 'Admin'
              })
          });

          if (res.ok) {
              fetchSchedules();
              setIsModalOpen(false);
          } else {
              alert("Failed to save schedule.");
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setSaving(false);
      }
  };

  const handleRemoveSchedule = async () => {
      if (!confirm("Are you sure you want to completely remove this exam schedule? This will clear the date and time.")) return;
      
      setSaving(true);
      try {
          const res = await fetch(`http://localhost:5000/api/exam-ops/schedules/${activeSchool.schedule_id}`, {
              method: 'DELETE'
          });
          if (res.ok) {
              fetchSchedules();
              setIsModalOpen(false);
          } else {
              alert("Failed to remove schedule.");
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setSaving(false);
      }
  };

  const filteredSchedules = schedules.filter(s => 
      s.name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalScheduled = schedules.filter(s => s.schedule_id).length;

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-white">
      
      {/* EDGE-TO-EDGE HEADER */}
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Center Schedules</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Assign exam execution dates to all network institutions.</p>
        </div>

        <div className="flex items-center gap-4 bg-slate-50 border border-slate-200 px-2 py-1.5 rounded-xl shadow-sm">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-3">Session</span>
            <select 
                value={session} 
                onChange={(e) => setSession(e.target.value)} 
                className="bg-white border border-slate-200 text-slate-800 text-sm font-bold rounded-lg px-4 py-1.5 outline-none focus:border-blue-500 shadow-sm transition-colors cursor-pointer"
            >
                <option value="2026">2026</option>
                <option value="2027">2027</option>
                <option value="2028">2028</option>
            </select>
        </div>
      </div>

      {/* EDGE-TO-EDGE TOOLBAR */}
      <div className="px-8 py-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 shrink-0">
          <div className="relative w-full md:max-w-md">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
              <input 
                  type="text" 
                  placeholder="Search by school name, code, or city..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all"
              />
          </div>
          
          <div className="flex items-center gap-6 w-full md:w-auto overflow-x-auto">
              <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Centers</p>
                  <p className="text-lg font-black text-slate-800 leading-none mt-1">{schedules.length}</p>
              </div>
              <div className="w-px h-6 bg-slate-300"></div>
              <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Scheduled</p>
                  <p className="text-lg font-black text-blue-600 leading-none mt-1">{totalScheduled}</p>
              </div>
              <div className="w-px h-6 bg-slate-300"></div>
              <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pending</p>
                  <p className="text-lg font-black text-amber-500 leading-none mt-1">{schedules.length - totalScheduled}</p>
              </div>
          </div>
      </div>

      {/* FULL-BLEED DATA TABLE */}
      <div className="flex-1 overflow-y-auto bg-white relative">
          <table className="w-full text-left border-collapse table-fixed">
              <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm border-b border-slate-200">
                  <tr>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[35%]">Institution Details</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[20%]">Location</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%]">Scheduled Date</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%]">Timing</th>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest text-right w-[15%]">Action</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {loading ? (
                      <tr><td colSpan="5" className="p-12 text-center text-slate-400 font-bold animate-pulse">Loading scheduling network...</td></tr>
                  ) : filteredSchedules.length === 0 ? (
                      <tr><td colSpan="5" className="p-12 text-center text-slate-500 font-medium">No institutions match your search.</td></tr>
                  ) : (
                      filteredSchedules.map((school) => (
                          <tr key={school.code} className="hover:bg-slate-50/70 transition-colors group">
                              <td className="px-8 py-4 truncate">
                                  <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center shrink-0 group-hover:bg-white group-hover:border-slate-300 transition-colors">
                                          <MdOutlineDomain className="text-xl" />
                                      </div>
                                      <div className="truncate">
                                          <p className="font-bold text-slate-900 text-sm truncate" title={school.name}>{school.name}</p>
                                          <p className="text-[10px] font-bold text-slate-500 font-mono mt-0.5 tracking-wide">{school.code}</p>
                                      </div>
                                  </div>
                              </td>
                              <td className="px-4 py-4 truncate">
                                  <p className="text-sm font-semibold text-slate-700 truncate" title={school.city}>{school.city}</p>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5 truncate">{school.state}</p>
                              </td>
                              <td className="px-4 py-4">
                                  {school.schedule_id ? (
                                      <div className="flex flex-col gap-1.5">
                                          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                              <MdEventNote className="text-blue-500 text-base shrink-0" />
                                              <span className="truncate">{new Date(school.exam_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                          </div>
                                          {school.date_type === 'estimated' ? (
                                              <span className="w-max px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest bg-amber-100 text-amber-700 border border-amber-200">
                                                  Estimated
                                              </span>
                                          ) : (
                                              <span className="w-max px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest bg-emerald-100 text-emerald-700 border border-emerald-200">
                                                  Final Date
                                              </span>
                                          )}
                                      </div>
                                  ) : (
                                      <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-widest border border-amber-200">
                                          Unscheduled
                                      </span>
                                  )}
                              </td>
                              <td className="px-4 py-4">
                                  {school.schedule_id ? (
                                      <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                                          <MdOutlineAccessTime className="text-slate-400 text-sm shrink-0" />
                                          <span className="truncate">{school.start_time} - {school.end_time}</span>
                                      </div>
                                  ) : (
                                      <span className="text-xs text-slate-300">-</span>
                                  )}
                              </td>
                              <td className="px-8 py-4 text-right">
                                  <button 
                                      onClick={() => openScheduleModal(school)}
                                      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all shadow-sm w-[110px] ${
                                          school.schedule_id 
                                              ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300' 
                                              : 'bg-blue-600 text-white hover:bg-blue-700 border border-transparent'
                                      }`}
                                  >
                                      {school.schedule_id ? <><MdEditCalendar className="text-base" /> Edit</> : 'Schedule'}
                                  </button>
                              </td>
                          </tr>
                      ))
                  )}
              </tbody>
          </table>
      </div>

      {/* SCHEDULE MODAL (SLIDE OVER) */}
      {isModalOpen && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
              
              <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col animate-fade-in border-l border-slate-200">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900">{activeSchool?.schedule_id ? 'Reschedule Center' : 'Create Schedule'}</h3>
                          <p className="text-xs font-semibold text-slate-500 mt-1">Session: {session}</p>
                      </div>
                      <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-500 transition-colors shadow-sm">
                          <MdClose className="text-lg" />
                      </button>
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                      <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 mb-6">
                          <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mb-1">Target Center</p>
                          <p className="font-bold text-blue-900 text-base">{activeSchool?.name}</p>
                          <p className="text-xs font-mono font-bold text-blue-600 mt-1">{activeSchool?.code}</p>
                      </div>

                      {activeSchool?.schedule_id && (
                          <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Currently Scheduled For</p>
                              <div className="flex items-center justify-between">
                                  <div className="flex flex-col gap-1">
                                      <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                          <MdEventNote className="text-blue-500 text-lg" />
                                          {new Date(activeSchool.exam_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                      </div>
                                      {activeSchool.date_type === 'estimated' ? (
                                          <span className="w-max px-2 py-0.5 mt-1 rounded text-[9px] font-black uppercase tracking-widest bg-amber-100 text-amber-700 border border-amber-200">
                                              Estimated
                                          </span>
                                      ) : (
                                          <span className="w-max px-2 py-0.5 mt-1 rounded text-[9px] font-black uppercase tracking-widest bg-emerald-100 text-emerald-700 border border-emerald-200">
                                              Final Date
                                          </span>
                                      )}
                                  </div>
                                  <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
                                      <MdOutlineAccessTime className="text-amber-500 text-lg" />
                                      {activeSchool.start_time} - {activeSchool.end_time}
                                  </div>
                              </div>
                          </div>
                      )}

                      {/* HISTORY TIMELINE */}
                      {activeSchool?.schedule_id && activeSchool.notes && (
                          <div className="mb-6 p-4 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto">
                              <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                  <MdHistory className="text-sm" /> Rescheduling History
                              </h4>
                              <div className="text-xs text-slate-700 whitespace-pre-line leading-relaxed border-l-2 border-slate-200 pl-3">
                                  {activeSchool.notes}
                              </div>
                          </div>
                      )}

                      <form id="schedule-form" onSubmit={handleSaveSchedule} className="space-y-6">
                          
                          <div className="mb-2">
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-3">Date Status <span className="text-red-500">*</span></label>
                              <div className="flex flex-col gap-3 bg-slate-50 p-4 border border-slate-200 rounded-xl">
                                  <label className="flex items-center gap-3 text-sm font-bold text-slate-700 cursor-pointer">
                                      <input 
                                          type="radio" 
                                          name="date_type" 
                                          value="estimated" 
                                          checked={formData.date_type === 'estimated'} 
                                          onChange={(e) => setFormData({...formData, date_type: e.target.value})} 
                                          className="accent-amber-500 w-4 h-4 cursor-pointer" 
                                      />
                                      <span className="text-amber-700">Estimated Date</span>
                                  </label>
                                  <label className="flex items-center gap-3 text-sm font-bold text-slate-700 cursor-pointer">
                                      <input 
                                          type="radio" 
                                          name="date_type" 
                                          value="final" 
                                          checked={formData.date_type === 'final'} 
                                          onChange={(e) => setFormData({...formData, date_type: e.target.value})} 
                                          className="accent-emerald-600 w-4 h-4 cursor-pointer" 
                                      />
                                      <span className="text-emerald-700">Final Confirmed Date</span>
                                  </label>
                              </div>
                          </div>

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
                                  {activeSchool?.schedule_id ? 'New Exam Date' : 'Exam Date'} <span className="text-red-500">*</span>
                              </label>
                              <div className="relative">
                                  <MdEventNote className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                                  <input 
                                      type="date" 
                                      required
                                      value={formData.exam_date}
                                      onChange={e => setFormData({...formData, exam_date: e.target.value})}
                                      className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                                  />
                              </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Start Time</label>
                                  <input 
                                      type="time" 
                                      required
                                      value={formData.start_time}
                                      onChange={e => setFormData({...formData, start_time: e.target.value})}
                                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                                  />
                              </div>
                              <div>
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">End Time</label>
                                  <input 
                                      type="time" 
                                      required
                                      value={formData.end_time}
                                      onChange={e => setFormData({...formData, end_time: e.target.value})}
                                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                                  />
                              </div>
                          </div>

                          {activeSchool?.schedule_id && (
                              <div>
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Reason for Reschedule (Required)</label>
                                  <textarea 
                                      rows="2"
                                      required
                                      value={formData.reschedule_reason}
                                      onChange={e => setFormData({...formData, reschedule_reason: e.target.value})}
                                      placeholder="e.g., Requested by principal, local holiday..."
                                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors resize-none"
                                  ></textarea>
                              </div>
                          )}
                          
                          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3 mt-4">
                              <MdCheckCircle className="text-emerald-500 text-xl shrink-0 mt-0.5" />
                              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                  Saving this schedule will make it available to assign Examiners and begin pre-exam workflow tasks.
                              </p>
                          </div>
                      </form>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 shrink-0">
                      {activeSchool?.schedule_id ? (
                          <button 
                              type="button"
                              onClick={handleRemoveSchedule}
                              disabled={saving}
                              className="py-3 rounded-xl font-bold text-sm text-red-600 bg-red-50 hover:bg-red-100 transition-colors shadow-sm flex items-center justify-center gap-2 border border-red-200"
                          >
                              <MdDeleteOutline className="text-lg" /> Remove
                          </button>
                      ) : (
                          <button 
                              onClick={() => setIsModalOpen(false)}
                              className="py-3 rounded-xl font-bold text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors shadow-sm"
                          >
                              Cancel
                          </button>
                      )}
                      
                      <button 
                          type="submit"
                          form="schedule-form"
                          disabled={saving}
                          className="py-3 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-md transition-all disabled:opacity-50 flex justify-center items-center gap-2 border border-transparent"
                      >
                          {saving ? 'Saving...' : 'Confirm Date'}
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}