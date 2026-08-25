"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { 
  MdArrowBack, MdOutlineBadge, MdPayment, MdWorkspacePremium, 
  MdSchool, MdEventNote, MdCheckCircle, MdOutlineSupervisorAccount, 
  MdPhone, MdEmail, MdLocationOn, MdWorkOutline, MdMoreVert, MdDescription,
  MdAttachMoney, MdSave, MdHistory, MdSend
} from 'react-icons/md';

const API_BASE_URL = 'https://cfac.in'; 

export default function ExaminerProfile() {
  const params = useParams();
  const router = useRouter();
  
  const [examiner, setExaminer] = useState(null);
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); 
  const [toast, setToast] = useState(null);
  
  const [adminName, setAdminName] = useState("Admin");
  const [honorariumInputs, setHonorariumInputs] = useState({});
  const [updatingDuty, setUpdatingDuty] = useState(null);
  const [newNote, setNewNote] = useState('');

  // Helper for UI Feedback
  const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  const fetchProfileData = async () => {
      setLoading(true);
      try {
          const res = await fetch(`${API_BASE_URL}/api/exam-ops/examiners/${params.id}`);
          if (!res.ok) throw new Error("Profile not found");
          
          const data = await res.json();
          setExaminer(data.examiner);
          setDuties(data.duties);
          
          // Seed the inputs with existing database amounts
          const initialInputs = {};
          data.duties.forEach(duty => {
              initialInputs[duty.id] = duty.honorarium_amount || '';
          });
          setHonorariumInputs(initialInputs);
          
      } catch (err) {
          console.error("Failed to fetch examiner:", err);
          setExaminer(null);
      } finally {
          setLoading(false);
      }
  };

  useEffect(() => {
    // Catch real admin name securely on load
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    setAdminName(currentUser.name || currentUser.full_name || 'Admin');

    if (params.id) fetchProfileData();
  }, [params.id]);

  const handleHonorariumChange = (dutyId, value) => {
      setHonorariumInputs(prev => ({ ...prev, [dutyId]: value }));
  };

  // --- THE FIX: SPLIT SAVE VS. PAY LOGIC ---
  const handleUpdateLedger = async (dutyId, actionType) => {
      setUpdatingDuty(dutyId);
      const amount = parseFloat(honorariumInputs[dutyId]) || 0;
      
      // 'Save' keeps it Pending, 'Pay' finalizes it
      const targetStatus = actionType === 'Pay' ? 'Paid' : 'Pending';
      
      try {
          const res = await fetch(`${API_BASE_URL}/api/exam-ops/duties/${dutyId}/honorarium`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  honorarium_amount: amount, 
                  honorarium_status: targetStatus 
              })
          });
          
          if (!res.ok) throw new Error("Failed to update ledger");
          
          fetchProfileData(); 
          showToast(actionType === 'Pay' ? "Payment finalized successfully!" : "Amount saved to pending ledger.");
          
      } catch (err) {
          showToast(`Error: ${err.message}`, "error");
      } finally {
          setUpdatingDuty(null);
      }
  };

  // --- ADD TIMELINE NOTE ---
  const handleAddNote = async () => {
      if (!newNote.trim()) return;
      try {
          const res = await fetch(`${API_BASE_URL}/api/exam-ops/examiners/${params.id}/conversations`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  text: newNote.trim(), 
                  date: new Date().toISOString(), 
                  adminName 
              })
          });
          
          if (!res.ok) throw new Error("Failed to save note");
          
          setNewNote('');
          fetchProfileData();
          showToast("Conversation note added.");
      } catch (err) {
          showToast("Failed to save conversation.", "error");
      }
  };

  if (loading) {
      return (
          <div className="flex-1 flex flex-col items-center justify-center h-full text-slate-400 bg-[#f8fafc] absolute inset-0">
              <div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
              <p className="font-bold tracking-widest uppercase text-xs animate-pulse">Loading Dossier...</p>
          </div>
      );
  }

  if (!examiner) {
      return (
          <div className="flex-1 flex flex-col items-center justify-center h-full bg-[#f8fafc] absolute inset-0">
              <div className="bg-red-50 text-red-600 p-8 rounded-2xl border border-red-100 max-w-md text-center">
                  <h2 className="text-xl font-black mb-2">Examiner Not Found</h2>
                  <p className="text-sm font-medium opacity-80">The requested profile does not exist or has been removed from the database.</p>
                  <button onClick={() => router.back()} className="mt-6 px-6 py-2.5 bg-red-600 text-white text-sm font-bold rounded-xl shadow-sm hover:bg-red-700 transition-colors">Return to Roster</button>
              </div>
          </div>
      );
  }

  // Math calculations
  const totalPending = duties.reduce((acc, curr) => curr.honorarium_status !== 'Paid' ? acc + Number(curr.honorarium_amount || 0) : acc, 0);
  const totalPaid = duties.reduce((acc, curr) => curr.honorarium_status === 'Paid' ? acc + Number(curr.honorarium_amount || 0) : acc, 0);
  const dutyCount = duties.length;

  let parsedQuals = [];
  try { 
      parsedQuals = JSON.parse(examiner.qualifications); 
      if (!Array.isArray(parsedQuals)) parsedQuals = [ { type: 'General', detail: String(examiner.qualifications) } ];
  } catch(e) {
      if (examiner.qualifications) {
          parsedQuals = [ { type: 'General', detail: examiner.qualifications } ];
      }
  }

  const conversations = examiner.operations_data?.conversations || [];

  const getPhotoUrl = (url) => {
      if (!url) return null;
      if (url.startsWith('http')) return url;
      return `${API_BASE_URL}/api/${url.replace(/^\/+/, '')}`;
  };

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-[#f8fafc] absolute inset-0">
      
      {/* Toast Notification System */}
      {toast && (
          <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[300] px-6 py-3 rounded-full shadow-lg font-bold text-sm animate-in slide-in-from-top-4 fade-in duration-300 ${toast.type === 'error' ? 'bg-red-600 text-white shadow-red-200' : 'bg-emerald-600 text-white shadow-emerald-200'}`}>
              {toast.message}
          </div>
      )}

      {/* TIGHTER, CLEANER HEADER */}
      <div className="px-5 py-3 border-b border-slate-200 bg-white flex items-center justify-between shrink-0 sticky top-0 z-30 shadow-sm">
        <div className="flex items-center gap-3">
            <button 
                onClick={() => router.back()}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-sm focus:outline-none"
            >
                <MdArrowBack className="text-lg" />
            </button>
            <div className="h-4 w-px bg-slate-200"></div>
            <div>
                <h1 className="text-base font-black text-slate-900 tracking-tight leading-none">{examiner.full_name}</h1>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">CFAC-EXM-{examiner.id.toString().padStart(4, '0')}</p>
            </div>
        </div>

        <div className="flex items-center gap-2">
            {examiner.id_document_url && (
                <a href={getPhotoUrl(examiner.id_document_url)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-lg text-xs font-bold shadow-sm hover:bg-blue-600 hover:text-white transition-all">
                    <MdOutlineBadge className="text-sm" /> View KYC
                </a>
            )}
            <button className="w-8 h-8 flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors shadow-sm">
                <MdMoreVert className="text-lg" />
            </button>
        </div>
      </div>

      {/* FULL EDGE-TO-EDGE WORKSPACE */}
      <div className="flex-1 overflow-y-auto p-2 md:p-4 pb-12 custom-scrollbar">
          <div className="w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-start">
              
              {/* LEFT COLUMN: WIDER ID CARD */}
              <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4 lg:sticky lg:top-2 pb-4">
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col relative">
                      <div className="h-24 w-full bg-slate-800 relative">
                          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-300 via-transparent to-transparent"></div>
                      </div>
                      
                      <div className="px-5 pb-5 relative flex flex-col items-center text-center">
                          <div className="w-24 h-24 rounded-2xl bg-white border-4 border-white shadow-xl flex items-center justify-center -mt-12 mb-3 overflow-hidden relative z-10">
                              {examiner.photo_url ? (
                                  <img src={getPhotoUrl(examiner.photo_url)} alt="Profile" className="w-full h-full object-cover" />
                              ) : (
                                  <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-300">
                                      <MdOutlineSupervisorAccount className="text-4xl" />
                                  </div>
                              )}
                          </div>
                          
                          <div className="mb-1.5">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest border ${examiner.status === 'Active' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-100 border-slate-200 text-slate-500'}`}>
                                  {examiner.status === 'Active' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>} {examiner.status || 'Unknown'}
                              </span>
                          </div>
                          <h2 className="text-xl font-black text-slate-900 tracking-tight">{examiner.full_name}</h2>
                      </div>

                      <div className="border-t border-slate-100 p-5 flex flex-col gap-4 bg-slate-50/50">
                          <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 shadow-sm"><MdPhone className="text-base" /></div>
                              <div className="min-w-0 pt-0.5">
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Phone</p>
                                  <p className="text-sm font-bold text-slate-900 truncate leading-none">{examiner.phone}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 shadow-sm"><MdEmail className="text-base" /></div>
                              <div className="min-w-0 pt-0.5">
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Email</p>
                                  <p className="text-sm font-bold text-slate-900 truncate leading-none" title={examiner.email}>{examiner.email || 'N/A'}</p>
                              </div>
                          </div>
                          <div className="flex items-start gap-3">
                              <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 shadow-sm"><MdLocationOn className="text-base" /></div>
                              <div className="pt-0.5">
                                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Address</p>
                                  <p className="text-xs font-bold text-slate-700 leading-snug">{examiner.address}</p>
                              </div>
                          </div>
                      </div>
                  </div>

                  {/* Financial Summary */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 opacity-5 pointer-events-none"><MdAttachMoney className="text-7xl" /></div>
                      <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                          <MdPayment className="text-blue-600 text-lg" /> Financial Overview
                      </h3>
                      
                      <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="bg-amber-50 p-3 rounded-xl border border-amber-100">
                              <p className="text-[9px] font-bold text-amber-500 uppercase tracking-widest mb-0.5">Pending Setup / Pay</p>
                              <p className="text-xl font-black text-amber-600 leading-none">₹{totalPending}</p>
                          </div>
                          <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-100">
                              <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mb-0.5">Paid</p>
                              <p className="text-xl font-black text-emerald-700 leading-none">₹{totalPaid}</p>
                          </div>
                      </div>

                      <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Duties</span>
                          <span className="text-xs font-black text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">{dutyCount}</span>
                      </div>
                  </div>
              </div>

              {/* RIGHT COLUMN: TABS & DATA */}
              <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4 pb-16 min-h-[75vh]">
                  
                  <div className="flex border-b border-slate-200 gap-6 px-1">
                      <button 
                          onClick={() => setActiveTab('overview')}
                          className={`pb-2.5 text-sm font-bold border-b-2 transition-colors relative ${
                              activeTab === 'overview' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                          }`}
                      >
                          Profile Details
                      </button>
                      <button 
                          onClick={() => setActiveTab('ledger')}
                          className={`pb-2.5 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 relative ${
                              activeTab === 'ledger' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                          }`}
                      >
                          Duty Ledger & Payouts
                          {totalPending > 0 && <span className="absolute -top-1 -right-2 flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span></span>}
                      </button>
                      <button 
                          onClick={() => setActiveTab('timeline')}
                          className={`pb-2.5 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 relative ${
                              activeTab === 'timeline' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                          }`}
                      >
                          Timeline & Notes
                      </button>
                  </div>

                  {/* TAB: OVERVIEW */}
                  {activeTab === 'overview' && (
                      <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
                          
                          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                              <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Personal Identification</h3>
                              </div>
                              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Father's Name</p>
                                      <p className="text-sm font-bold text-slate-900">{examiner.father_name || 'Not Provided'}</p>
                                  </div>
                                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">WhatsApp Number</p>
                                      <p className="text-sm font-bold text-slate-900">{examiner.whatsapp || 'Not Provided'}</p>
                                  </div>
                                  <div className="md:col-span-2 mt-1">
                                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Specialized Details & Notes</p>
                                      <div className="text-sm font-medium text-slate-800 leading-relaxed bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                          {examiner.other_details || 'No additional specialized details provided.'}
                                      </div>
                                  </div>
                              </div>
                          </div>

                          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                                  <MdWorkOutline className="text-blue-600 text-lg" />
                                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Background & Qualifications</h3>
                              </div>
                              <div className="p-5">
                                  {parsedQuals.length > 0 ? (
                                      <div className="grid grid-cols-1 gap-2.5">
                                          {parsedQuals.map((q, i) => (
                                              <div key={i} className="flex items-center gap-4 p-3.5 rounded-xl border border-slate-200 bg-white hover:border-blue-300 transition-colors shadow-sm group">
                                                  <div className={`shrink-0 w-28 py-1 rounded-md text-[9px] font-black uppercase tracking-widest text-center border ${
                                                      q.type === 'Experience' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 
                                                      q.type === 'Certification' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                                      'bg-blue-50 text-blue-700 border-blue-200'
                                                  }`}>
                                                      {q.type || 'General'}
                                                  </div>
                                                  <p className="text-sm font-bold text-slate-800 leading-snug group-hover:text-blue-900 transition-colors">{q.detail}</p>
                                              </div>
                                          ))}
                                      </div>
                                  ) : (
                                      <div className="py-8 text-center border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                                          <p className="text-sm font-bold text-slate-400">No professional qualifications listed.</p>
                                      </div>
                                  )}
                              </div>
                          </div>
						  
						  {/* Internal Office Remarks */}
                          {examiner.remarks && (
                              <div className="bg-[#fffbeb] rounded-2xl border border-amber-200 shadow-sm overflow-hidden">
                                  <div className="p-3.5 border-b border-amber-200/50 bg-amber-100/50 flex items-center gap-2">
                                      <MdDescription className="text-amber-600 text-lg" />
                                      <h3 className="text-[10px] font-black text-amber-900 uppercase tracking-widest">Internal Office Remarks</h3>
                                  </div>
                                  <div className="p-4">
                                      <p className="text-sm font-bold text-amber-900 leading-relaxed">
                                          {examiner.remarks}
                                      </p>
                                  </div>
                              </div>
                          )}
						  
                      </div>
                  )}

                  {/* TAB: TIMELINE & NOTES */}
                  {activeTab === 'timeline' && (
                      <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 flex flex-col h-full bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                          <div className="p-5 border-b border-slate-100 bg-slate-50/50">
                              <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Conversations Log</h3>
                              <p className="text-xs text-slate-500 font-semibold mt-1">Keep a secure internal record of communications with this examiner.</p>
                          </div>
                          
                          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/30 custom-scrollbar max-h-[400px]">
                              {conversations.length === 0 ? (
                                  <div className="text-center py-10 text-sm font-semibold text-slate-400">No conversations recorded yet.</div>
                              ) : (
                                  conversations.map((conv, idx) => (
                                      <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                          <div className="flex justify-between items-start mb-2 gap-2">
                                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{conv.addedBy}</span>
                                              <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 shrink-0">
                                                  {new Date(conv.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                              </span>
                                          </div>
                                          <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.text}</p>
                                      </div>
                                  ))
                              )}
                          </div>
                          
                          <div className="p-4 border-t border-slate-100 bg-white shrink-0">
                              <div className="flex items-center gap-3">
                                  <input
                                      type="text"
                                      placeholder="Type new conversation note..."
                                      value={newNote}
                                      onChange={(e) => setNewNote(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                                      className="flex-1 text-sm border border-slate-300 rounded-xl px-4 py-2.5 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                                  />
                                  <button 
                                      onClick={handleAddNote}
                                      disabled={!newNote.trim()}
                                      className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-md hover:bg-blue-700 transition-all disabled:opacity-50 flex items-center gap-2"
                                  >
                                      <MdSend className="text-lg" /> Save
                                  </button>
                              </div>
                          </div>
                      </div>
                  )}

                  {/* TAB: DUTY LEDGER & PAYOUTS */}
                  {activeTab === 'ledger' && (
                      <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 space-y-4 max-w-4xl">
                          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                              <div>
                                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Allocation History</h3>
                                  <p className="text-xs text-slate-500 mt-0.5 font-semibold">Track assigned centers and process honorarium payouts.</p>
                              </div>
                              <button className="flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg text-xs font-bold shadow-sm hover:bg-amber-100 transition-colors w-full sm:w-auto">
                                  <MdWorkspacePremium className="text-base" /> Generate Certificate
                              </button>
                          </div>

                          <div className="space-y-3">
                              {duties.length === 0 ? (
                                  <div className="py-16 text-center bg-white border border-slate-200 rounded-2xl shadow-sm">
                                      <MdSchool className="text-5xl text-slate-200 mx-auto mb-3" />
                                      <p className="text-sm font-bold text-slate-500">No centers assigned yet.</p>
                                  </div>
                              ) : duties.map((duty) => {
                                  const isPaid = duty.honorarium_status === 'Paid';
                                  const dateString = duty.exam_date ? new Date(duty.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBD';
                                  
                                  return (
                                      <div key={duty.id} className={`bg-white p-4 rounded-xl border ${isPaid ? 'border-emerald-200 shadow-sm shadow-emerald-50' : 'border-slate-200 shadow-sm hover:border-slate-300'} flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden transition-colors`}>
                                          {isPaid && <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>}
                                          
                                          <div className="flex-1 min-w-0 pl-1.5">
                                              <div className="flex items-center gap-2.5 mb-1">
                                                <div className={`w-7 h-7 rounded-md flex items-center justify-center border shrink-0 ${isPaid ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                                                    <MdSchool className="text-base" />
                                                </div>
                                                <h4 className="font-bold text-slate-900 text-sm truncate" title={duty.school_name}>{duty.school_name || 'Unknown Center'}</h4>
                                              </div>
                                              <div className="flex items-center gap-3 ml-9">
                                                  <span className="px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-600 text-[9px] font-bold font-mono uppercase tracking-widest leading-none">{duty.school_code}</span>
                                                  <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1"><MdEventNote className="text-sm text-slate-400" /> {dateString}</p>
                                              </div>
                                          </div>
                                          
                                          {/* --- THE FIX: SPLIT SAVE & PAY BUTTONS --- */}
                                          <div className="w-full md:w-auto shrink-0 flex items-center justify-end border-t md:border-t-0 border-slate-100 pt-3 md:pt-0">
                                              {isPaid ? (
                                                  <div className="flex items-center gap-3 bg-emerald-50/50 px-4 py-2 rounded-lg border border-emerald-100">
                                                      <div className="text-right">
                                                          <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-widest mb-0.5 leading-none">Cleared Payout</p>
                                                          <p className="text-lg font-black text-emerald-700 leading-none">₹{duty.honorarium_amount}</p>
                                                      </div>
                                                      <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white shadow-sm shrink-0">
                                                          <MdCheckCircle className="text-lg" />
                                                      </div>
                                                  </div>
                                              ) : (
                                                  <div className="flex items-center gap-2 w-full md:w-auto">
                                                      <div className="relative w-full md:w-32">
                                                          <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                                                              <span className="text-slate-500 font-bold text-sm">₹</span>
                                                          </div>
                                                          <input 
                                                              type="number" 
                                                              value={honorariumInputs[duty.id] !== undefined ? honorariumInputs[duty.id] : ''}
                                                              onChange={(e) => handleHonorariumChange(duty.id, e.target.value)}
                                                              placeholder="0" 
                                                              className="w-full h-10 pl-7 pr-3 text-sm font-bold border border-slate-300 rounded-lg text-slate-900 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all" 
                                                          />
                                                      </div>
                                                      
                                                      <button 
                                                          onClick={() => handleUpdateLedger(duty.id, 'Save')}
                                                          disabled={updatingDuty === duty.id}
                                                          className="h-10 px-3 bg-white text-slate-600 border border-slate-300 rounded-lg font-bold text-xs uppercase tracking-wider hover:bg-slate-50 hover:text-blue-600 shadow-sm transition-colors disabled:opacity-50"
                                                          title="Save pending amount"
                                                      >
                                                          <MdSave className="text-lg" />
                                                      </button>

                                                      <button 
                                                          onClick={() => {
                                                              if (window.confirm('Are you sure you want to finalize this payment?')) {
                                                                  handleUpdateLedger(duty.id, 'Pay');
                                                              }
                                                          }}
                                                          disabled={updatingDuty === duty.id}
                                                          className="h-10 px-4 bg-emerald-600 text-white rounded-lg font-bold text-xs uppercase tracking-wider hover:bg-emerald-700 shadow-sm transition-colors disabled:opacity-50"
                                                      >
                                                          {updatingDuty === duty.id ? '...' : 'Mark Paid'}
                                                      </button>
                                                  </div>
                                              )}
                                          </div>

                                      </div>
                                  );
                              })}
                          </div>
                      </div>
                  )}
              </div>
          </div>
      </div>
    </div>
  );
}