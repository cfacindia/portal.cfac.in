"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdSearch, 
  MdAddBox, 
  MdClose,
  MdEdit,
  MdOutlineSupervisorAccount,
  MdPhone,
  MdEmail,
  MdWorkspacePremium,
  MdUploadFile,
  MdOutlineBadge,
  MdDeleteOutline,
  MdOutlineAccessTime
} from 'react-icons/md';

// Helper to reliably get local datetime string for input
const getLocalISOString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
};

export default function ExaminerRoster() {
  const router = useRouter();
  const [examiners, setExaminers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals & States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adminName, setAdminName] = useState("Admin");
  
  // Timeline State
  const [examinerTimelineModal, setExaminerTimelineModal] = useState(null);
  const [newNote, setNewNote] = useState({ text: '', date: '' });

  // Form State
  const [formData, setFormData] = useState({
      id: null, full_name: '', father_name: '', phone: '', whatsapp: '', email: '', 
      address: '', other_details: '', remarks: '',
      photo_url: '', id_document_url: ''
  });

  // Dynamic Qualifications State
  const [qualifications, setQualifications] = useState([
      { id: Date.now(), type: 'Education', detail: '' }
  ]);

  const [files, setFiles] = useState({ photo: null, id_doc: null });

  useEffect(() => {
    // Catch real admin name securely on load
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    setAdminName(currentUser.name || currentUser.full_name || 'Admin');
    
    fetchExaminers();
  }, []);

  const fetchExaminers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/examiners`);
      if (res.ok) setExaminers(await res.json());
      else throw new Error("API not ready");
    } catch (err) {
      console.error("Failed to load examiners", err);
      // Dummy data for UI demonstration
      setExaminers([
          { 
              id: 1, full_name: 'Rajesh Sharma', phone: '9876543210', email: 'rajesh@example.com', 
              qualifications: '[{"type":"Education","detail":"M.F.A in Fine Arts"}, {"type":"Experience","detail":"5 Years as Lead Art Teacher"}]', 
              pending_dues: 2500, duty_count: 3, status: 'Active', operations_data: { conversations: [] }
          },
          { 
              id: 2, full_name: 'Anita Desai', phone: '9123456780', email: 'anita.d@example.com', 
              qualifications: '[{"type":"Education","detail":"B.F.A"}]', 
              pending_dues: 0, duty_count: 1, status: 'Active', operations_data: { conversations: [] } 
          },
          { 
              id: 3, full_name: 'Vikram Singh', phone: '9988776655', email: 'vikram@example.com', 
              qualifications: '[{"type":"Certification","detail":"Diploma in Craft"}]', 
              pending_dues: 0, duty_count: 0, status: 'Active', operations_data: { conversations: [] } 
          }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // --- PERFECTED EDIT LOGIC ---
  const openForm = (examiner = null) => {
      if (examiner) {
          setFormData({ ...examiner });
          try {
              const parsed = JSON.parse(examiner.qualifications);
              if (Array.isArray(parsed) && parsed.length > 0) {
                  setQualifications(parsed);
              } else {
                  setQualifications([{ id: Date.now(), type: 'Education', detail: examiner.qualifications || '' }]);
              }
          } catch (e) {
              setQualifications([{ id: Date.now(), type: 'Education', detail: examiner.qualifications || '' }]);
          }
      } else {
          setFormData({
              id: null, full_name: '', father_name: '', phone: '', whatsapp: '', email: '', 
              address: '', other_details: '', remarks: '',
              photo_url: '', id_document_url: ''
          });
          setQualifications([{ id: Date.now(), type: 'Education', detail: '' }]);
      }
      setFiles({ photo: null, id_doc: null });
      setIsFormOpen(true);
  };

  const addQualification = () => setQualifications([...qualifications, { id: Date.now(), type: 'Education', detail: '' }]);
  const updateQualification = (id, field, value) => setQualifications(qualifications.map(q => q.id === id ? { ...q, [field]: value } : q));
  const removeQualification = (id) => setQualifications(qualifications.filter(q => q.id !== id));

  const handleSaveExaminer = async (e) => {
      e.preventDefault();
      setSaving(true);
      
      try {
          const formDataToSend = new FormData();
          formDataToSend.append('id', formData.id || ''); 
          formDataToSend.append('full_name', formData.full_name);
          formDataToSend.append('father_name', formData.father_name);
          formDataToSend.append('phone', formData.phone);
          formDataToSend.append('whatsapp', formData.whatsapp);
          formDataToSend.append('email', formData.email);
          formDataToSend.append('address', formData.address);
          formDataToSend.append('other_details', formData.other_details);
          formDataToSend.append('remarks', formData.remarks);
          formDataToSend.append('qualifications', JSON.stringify(qualifications));

          if (files.photo) formDataToSend.append('photo', files.photo);
          if (files.id_doc) formDataToSend.append('id_doc', files.id_doc);

          const res = await fetch(`https://cfac.in/api/exam-ops/examiners`, {
              method: 'POST',
              body: formDataToSend
          });

          if (!res.ok) {
              const errorData = await res.json();
              throw new Error(errorData.error || 'Failed to save examiner profile.');
          }

          alert(`Examiner ${formData.id ? 'Updated' : 'Registered'} Successfully!`);
          setIsFormOpen(false); 
          fetchExaminers();     
          
      } catch (err) {
          console.error("Save Error:", err);
          alert(`Error: ${err.message}`);
      } finally {
          setSaving(false);
      }
  };

  // --- ADD EXAMINER TIMELINE NOTE ---
  const addExaminerNote = async () => {
    if (!newNote.text.trim()) return;
    const textToSave = newNote.text.trim();
    const dateToSave = new Date(newNote.date).toISOString();

    try {
        const response = await fetch(`https://cfac.in/api/exam-ops/examiners/${examinerTimelineModal}/conversations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: textToSave, date: dateToSave, adminName })
        });

        if (response.ok) {
            const data = await response.json();
            setExaminers(prev => prev.map(ex => {
                if (ex.id === examinerTimelineModal) {
                    return { 
                        ...ex, 
                        operations_data: { 
                            ...ex.operations_data, 
                            conversations: data.conversations 
                        } 
                    };
                }
                return ex;
            }));
            setNewNote({ text: '', date: getLocalISOString() });
        } else {
             alert("Failed to save note to server.");
        }
    } catch (error) {
        alert("Network error saving note.");
    }
  };

  const handleGenerateCertificate = (examiner) => {
      alert(`Generating Official Certificate of Honour for ${examiner.full_name}...`);
  };

  const displayQualificationsFlat = (qualString) => {
      try {
          const parsed = JSON.parse(qualString);
          if (Array.isArray(parsed)) {
              return parsed.map(q => q.detail).join(', ');
          }
      } catch(e) {}
      return qualString || 'N/A';
  };

  const filteredExaminers = examiners.filter(e => 
      e.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      e.phone?.includes(searchQuery)
  );

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-white">
      
      {/* HEADER */}
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Examiner Roster</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage invigilator profiles, duty allocations, and honorariums.</p>
        </div>

        <button 
            onClick={() => openForm(null)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-sm"
        >
            <MdAddBox className="text-lg" /> Register Examiner
        </button>
      </div>

      {/* TOOLBAR */}
      <div className="px-8 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-6 shrink-0 h-[70px]">
          <div className="relative w-full md:max-w-md">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
              <input 
                  type="text" 
                  placeholder="Search by name or phone..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all"
              />
          </div>
          
          <div className="flex items-center gap-6 overflow-x-auto">
              <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Examiners</p>
                  <p className="text-lg font-black text-slate-800 leading-none mt-1">{examiners.length}</p>
              </div>
              <div className="w-px h-6 bg-slate-300"></div>
              <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Duties</p>
                  <p className="text-lg font-black text-blue-600 leading-none mt-1">{examiners.reduce((acc, curr) => acc + (curr.duty_count || 0), 0)}</p>
              </div>
              <div className="w-px h-6 bg-slate-300"></div>
              <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pending Payouts</p>
                  <p className="text-lg font-black text-red-500 leading-none mt-1">₹{examiners.reduce((acc, curr) => acc + parseFloat(curr.pending_dues || 0), 0).toLocaleString('en-IN')}</p>
              </div>
          </div>
      </div>

      {/* FULL-BLEED DATA TABLE */}
      <div className="flex-1 overflow-y-auto bg-white relative">
          <table className="w-full text-left border-collapse table-fixed">
              <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm border-b border-slate-200">
                  <tr>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[30%]">Examiner Profile</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[20%]">Contact Info</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%] text-center">Allocations</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%] text-right">Honorarium Due</th>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest text-right w-[20%]">Actions</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {loading ? (
                      <tr><td colSpan="5" className="p-12 text-center text-slate-400 font-bold animate-pulse">Loading roster...</td></tr>
                  ) : filteredExaminers.length === 0 ? (
                      <tr><td colSpan="5" className="p-12 text-center text-slate-500 font-medium">No examiners match your search.</td></tr>
                  ) : (
                      filteredExaminers.map((examiner) => (
                          <tr 
                              key={examiner.id} 
                              className="hover:bg-slate-50/70 transition-colors group cursor-pointer" 
                              onClick={() => router.push(`/dashboard/annual-exams/examiners/${examiner.id}`)}
                          >
                              <td className="px-8 py-4 truncate">
                                  <div className="flex items-center gap-4">
                                      <div className="w-10 h-10 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 overflow-hidden">
                                          {examiner.photo_url ? (
                                              <img src={examiner.photo_url.startsWith('http') ? examiner.photo_url : `https://cfac.in/api${examiner.photo_url}`} alt="Profile" className="w-full h-full object-cover" />
                                          ) : (
                                              <MdOutlineSupervisorAccount className="text-xl" />
                                          )}
                                      </div>
                                      <div className="truncate">
                                          <p className="font-bold text-slate-900 text-sm truncate" title={examiner.full_name}>{examiner.full_name}</p>
                                          <p className="text-[10px] font-bold text-slate-500 mt-0.5 tracking-wide truncate" title={displayQualificationsFlat(examiner.qualifications)}>
                                              {displayQualificationsFlat(examiner.qualifications)}
                                          </p>
                                      </div>
                                  </div>
                              </td>
                              <td className="px-4 py-4 truncate">
                                  <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5 truncate"><MdPhone className="text-slate-400" /> {examiner.phone}</p>
                                  <p className="text-[10px] font-bold text-slate-400 mt-0.5 truncate flex items-center gap-1.5"><MdEmail className="text-slate-300" /> {examiner.email || 'N/A'}</p>
                              </td>
                              <td className="px-4 py-4 text-center">
                                  <span className={`inline-flex items-center justify-center min-w-[30px] h-7 px-2 rounded-md text-xs font-bold border ${examiner.duty_count > 0 ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-50 text-slate-500 border-slate-200'}`}>
                                      {examiner.duty_count || 0} Centers
                                  </span>
                              </td>
                              
                              {/* --- UPDATED 3-WAY HONORARIUM LOGIC --- */}
                              <td className="px-4 py-4 text-right">
    {(!examiner.duty_count || examiner.duty_count === 0) ? (
        <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-200">No Duties</span>
    ) : examiner.unpaid_count > 0 ? (
        examiner.pending_dues > 0 ? (
            <span className="text-sm font-black text-red-600">₹{examiner.pending_dues}</span>
        ) : (
            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">Pending Setup</span>
        )
    ) : (
        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded border border-emerald-100">Cleared</span>
    )}
</td>

                              <td className="px-8 py-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                      {/* Quick Action: Generate Certificate */}
                                      <button 
                                          onClick={(e) => { e.stopPropagation(); handleGenerateCertificate(examiner); }}
                                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 hover:border-amber-300 transition-all shadow-sm text-xs font-bold"
                                          title="Download Certificate of Honour"
                                      >
                                          <MdWorkspacePremium className="text-base" />
                                      </button>
                                      
                                      {/* --- NEW TIMELINE BUTTON --- */}
                                      <button 
                                          onClick={(e) => { 
                                              e.stopPropagation(); 
                                              setNewNote({ text: '', date: getLocalISOString() });
                                              setExaminerTimelineModal(examiner.id); 
                                          }}
                                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all shadow-sm"
                                          title="Conversations Timeline"
                                      >
                                          <MdOutlineAccessTime className="text-lg" />
                                      </button>

                                      {/* Edit Button */}
                                      <button 
                                          onClick={(e) => { e.stopPropagation(); openForm(examiner); }}
                                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all shadow-sm"
                                          title="Edit Details"
                                      >
                                          <MdEdit className="text-lg" />
                                      </button>
                                  </div>
                              </td>
                          </tr>
                      ))
                  )}
              </tbody>
          </table>
      </div>

      {/* EXAMINER TIMELINE MODAL */}
      {examinerTimelineModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex flex-col justify-end md:items-center md:justify-center p-0 md:p-4 animate-in fade-in duration-200" onClick={() => setExaminerTimelineModal(null)}>
              <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col border border-slate-200 h-[85vh] md:h-[650px] animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                  
                  {/* Modal Header */}
                  <div className="p-4 md:p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                              <MdOutlineAccessTime className="text-blue-600" /> Conversations Log
                          </h3>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5 truncate max-w-[250px] md:max-w-xs">
                              {examiners.find(e => e.id === examinerTimelineModal)?.full_name}
                          </p>
                      </div>
                      <button type="button" onClick={() => setExaminerTimelineModal(null)} className="text-slate-400 hover:text-red-500 transition-colors bg-white p-2 rounded-md border border-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"><MdClose className="text-xl" /></button>
                  </div>
                  
                  {/* Conversations List */}
                  <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 bg-slate-50/50 custom-scrollbar">
                      {(() => {
                          const ex = examiners.find(e => e.id === examinerTimelineModal);
                          const convs = ex?.operations_data?.conversations || [];
                          
                          if (convs.length === 0) {
                              return <div className="text-center py-10 text-sm font-semibold text-slate-400">No conversations recorded yet.</div>;
                          }
                          
                          return convs.map((conv, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
                                  <div className="flex justify-between items-start mb-2 gap-2">
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{conv.addedBy}</span>
                                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 shrink-0">
                                          {new Date(conv.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                      </span>
                                  </div>
                                  <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.text}</p>
                              </div>
                          ));
                      })()}
                  </div>
                  
                  {/* Add New Note Section */}
                  <div className="p-4 md:p-5 border-t border-slate-200 bg-white shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                      <div className="flex flex-col gap-3">
                          <input 
                              type="datetime-local" 
                              value={newNote.date}
                              onChange={(e) => setNewNote({...newNote, date: e.target.value})}
                              className="w-full md:w-48 text-sm font-bold border border-slate-300 rounded-lg px-3 py-2.5 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                          />
                          <div className="flex flex-col md:flex-row gap-3">
                              <textarea
                                  placeholder="Type new conversation note..."
                                  value={newNote.text}
                                  onChange={(e) => setNewNote({...newNote, text: e.target.value})}
                                  className="flex-1 text-sm border border-slate-300 rounded-xl px-4 py-3 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none min-h-[50px]"
                              ></textarea>
                              <button 
                                  type="button"
                                  onClick={addExaminerNote}
                                  disabled={!newNote.text.trim()}
                                  className="px-5 py-3 md:py-0 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-md hover:bg-blue-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 focus:ring-4 focus:ring-blue-500/20"
                              >
                                  Save Note
                              </button>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* EXAMINER REGISTRATION / EDIT FORM (SLIDE OVER) */}
      {isFormOpen && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsFormOpen(false)}></div>
              
              <div className="w-full max-w-xl bg-white h-full shadow-2xl relative z-10 flex flex-col animate-fade-in border-l border-slate-200">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900">{formData.id ? 'Edit Examiner Profile' : 'Examiner Registration'}</h3>
                          <p className="text-xs font-semibold text-slate-500 mt-1">{formData.id ? 'Update official details' : 'Create official invigilator profile'}</p>
                      </div>
                      <button onClick={() => setIsFormOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-500 transition-colors shadow-sm">
                          <MdClose className="text-lg" />
                      </button>
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                      <form id="examiner-form" onSubmit={handleSaveExaminer} className="space-y-6">
                          
                          <div className="grid grid-cols-2 gap-4">
                              <div className="col-span-2">
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Full Name <span className="text-red-500">*</span></label>
                                  <input type="text" required value={formData.full_name} onChange={e => setFormData({...formData, full_name: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm" />
                              </div>
                              <div className="col-span-2">
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Father's Name <span className="text-red-500">*</span></label>
                                  <input type="text" required value={formData.father_name} onChange={e => setFormData({...formData, father_name: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm" />
                              </div>
                              
                              <div>
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Phone No. <span className="text-red-500">*</span></label>
                                  <input type="text" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm" />
                              </div>
                              <div>
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">WhatsApp No. <span className="text-red-500">*</span></label>
                                  <input type="text" required value={formData.whatsapp} onChange={e => setFormData({...formData, whatsapp: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm" />
                              </div>

                              <div className="col-span-2">
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Email Address <span className="text-red-500">*</span></label>
                                  <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm" />
                              </div>

                              <div className="col-span-2">
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Full Address <span className="text-red-500">*</span></label>
                                  <textarea required rows="2" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm resize-none"></textarea>
                              </div>

                              {/* DYNAMIC QUALIFICATIONS & EXPERIENCE ARRAY */}
                              <div className="col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
                                  <div className="flex justify-between items-center mb-4">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block">Background & Experience <span className="text-red-500">*</span></label>
                                      <button 
                                          type="button" 
                                          onClick={addQualification} 
                                          className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1 border border-blue-200"
                                      >
                                          <MdAddBox className="text-base" /> Add Row
                                      </button>
                                  </div>
                                  
                                  <div className="space-y-3">
                                      {qualifications.map((qual) => (
                                          <div key={qual.id} className="flex items-start gap-3">
                                              <select 
                                                  value={qual.type}
                                                  onChange={(e) => updateQualification(qual.id, 'type', e.target.value)}
                                                  className="w-1/3 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 outline-none focus:border-blue-500 shadow-sm"
                                              >
                                                  <option value="Education">Education</option>
                                                  <option value="Experience">Experience</option>
                                                  <option value="Certification">Certification</option>
                                              </select>
                                              
                                              <input 
                                                  type="text" 
                                                  required
                                                  placeholder={qual.type === 'Experience' ? "e.g., 5 Years as Lead Art Teacher" : "e.g., M.F.A in Fine Arts"}
                                                  value={qual.detail}
                                                  onChange={(e) => updateQualification(qual.id, 'detail', e.target.value)}
                                                  className="flex-1 px-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm"
                                              />
                                              
                                              {qualifications.length > 1 && (
                                                  <button 
                                                      type="button" 
                                                      onClick={() => removeQualification(qual.id)}
                                                      className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 bg-white border border-slate-200 rounded-lg transition-colors shadow-sm shrink-0"
                                                      title="Remove this row"
                                                  >
                                                      <MdDeleteOutline className="text-lg" />
                                                  </button>
                                              )}
                                          </div>
                                      ))}
                                  </div>
                              </div>

                              <div className="col-span-2">
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Other Details</label>
                                  <textarea rows="2" value={formData.other_details} onChange={e => setFormData({...formData, other_details: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm resize-none"></textarea>
                              </div>
                              <div className="col-span-2">
                                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Remarks</label>
                                  <textarea rows="2" value={formData.remarks} onChange={e => setFormData({...formData, remarks: e.target.value})} className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm resize-none"></textarea>
                              </div>

                              <div className="col-span-2 p-5 bg-blue-50 rounded-xl border border-blue-100 flex flex-col gap-4">
                                  <div>
                                      <label className="text-[11px] font-bold text-blue-800 uppercase tracking-widest block mb-2 flex items-center gap-1"><MdUploadFile /> Upload Passport Photo</label>
                                      <input type="file" accept="image/*" onChange={e => setFiles({...files, photo: e.target.files[0]})} className="w-full text-xs bg-white border border-blue-200 rounded-lg p-2 font-semibold" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-blue-800 uppercase tracking-widest block mb-2 flex items-center gap-1"><MdOutlineBadge /> Upload Govt. ID Document</label>
                                      <input type="file" accept="image/*,.pdf" onChange={e => setFiles({...files, id_doc: e.target.files[0]})} className="w-full text-xs bg-white border border-blue-200 rounded-lg p-2 font-semibold" />
                                  </div>
                              </div>
                          </div>
                      </form>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 shrink-0">
                      <button onClick={() => setIsFormOpen(false)} className="py-3 rounded-xl font-bold text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors shadow-sm">Cancel</button>
                      <button type="submit" form="examiner-form" disabled={saving} className="py-3 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-md transition-all disabled:opacity-50">
                          {saving ? 'Saving...' : 'Save Profile'}
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}