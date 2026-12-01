"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolFeeApprovals() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [filter, setFilter] = useState('Processing');
  const [selectedSession, setSelectedSession] = useState('2026');
  const [isCurrentSessionLocked, setIsCurrentSessionLocked] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    const savedSession = localStorage.getItem('cfac_selected_session') || '2026';
    setSelectedSession(savedSession);
    
    const checkLock = async (schCode, sess) => {
        try {
            const sRes = await fetch(`https://cfac.in/api/school-sessions/${schCode}`);
            if (sRes.ok) {
                const sData = await sRes.json();
                const match = (sData.sessions || []).find(s => s.session_name === sess);
                setIsCurrentSessionLocked(match ? (match.is_locked === true || match.is_locked === 1 || match.status === 'Archived') : false);
            }
        } catch(e) {}
    };
    checkLock(parsedSchool.code, savedSession);

    fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
      .then(res => res.json())
      .then(data => {
          setSchool(data);
          fetchInvoices(data, savedSession);
      }).catch(() => {
          setSchool(parsedSchool);
          fetchInvoices(parsedSchool, savedSession);
      });

    const handleSessionChange = (e) => {
        if (e.detail && e.detail.session) {
            setSelectedSession(e.detail.session);
            if (typeof e.detail.isLocked !== 'undefined') {
                setIsCurrentSessionLocked(e.detail.isLocked || e.detail.isArchived || false);
            } else {
                checkLock(parsedSchool.code, e.detail.session);
            }
            fetchInvoices(parsedSchool, e.detail.session);
        }
    };
    window.addEventListener('cfac_session_changed', handleSessionChange);
    return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
  }, []);

  const fetchInvoices = async (currentSchool, targetSession) => {
    const sessionToFetch = targetSession || selectedSession || localStorage.getItem('cfac_selected_session') || '2026';
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}?session=${encodeURIComponent(sessionToFetch)}&t=${Date.now()}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const cleanInvoices = rawInvoices.map(inv => ({
              ...inv,
              course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
      }
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePayment = async (invoiceId) => {
      if (isCurrentSessionLocked) {
          alert(`Session ${selectedSession} is locked. Approving payments is disabled.`);
          return;
      }
      if(!window.confirm("Are you sure you have verified this payment? This will instantly send an official PDF-ready receipt to the student.")) return;
      
      setApprovingId(invoiceId);
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/approve`, { 
              method: 'PUT', 
              headers: { 'Content-Type': 'application/json' }, 
              body: JSON.stringify({ exact_time: new Date().toISOString(), actual_received: invoices.find(i => i.id === invoiceId)?.amount }) 
          });
          if (res.ok) fetchInvoices(school);
          else alert("Failed to approve payment. Please check server logs.");
      } catch (err) {
          alert("Network error.");
      } finally {
          setApprovingId(null);
      }
  };

  const handleRejectPayment = async (invoiceId) => {
      if (isCurrentSessionLocked) {
          alert(`Session ${selectedSession} is locked. Rejecting payments is disabled.`);
          return;
      }
      if(!window.confirm("Are you sure you want to REJECT this payment? The fee will be sent back to the student's portal as 'Unpaid Dues'.")) return;
      
      setRejectingId(invoiceId);
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/reject`, { method: 'PUT' });
          if (res.ok) fetchInvoices(school);
          else alert("Failed to reject payment. Please check server logs.");
      } catch (err) {
          alert("Network error.");
      } finally {
          setRejectingId(null);
      }
  };

  const filteredInvoices = invoices.filter(inv => inv.status === filter);

  if (!school) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12 relative">
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 relative overflow-hidden z-10">
        <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span className="text-3xl">🔐</span> Fee Administration
          </h2>
          <p className="text-slate-500 font-medium mt-1">Verify payments and generate financial reports.</p>
        </div>
        
        <div className="flex bg-slate-100 p-1.5 rounded-xl overflow-x-auto w-full xl:w-auto shadow-inner hide-scrollbar">
            <button onClick={() => setFilter('Processing')} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${filter === 'Processing' ? 'bg-white text-amber-600 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
                Needs Verification <span className="ml-1 bg-amber-100 text-amber-700 py-0.5 px-2 rounded-full text-xs">{invoices.filter(i => i.status === 'Processing').length}</span>
            </button>
            <button onClick={() => setFilter('Paid')} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${filter === 'Paid' ? 'bg-white text-emerald-600 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
                Approved & Paid
            </button>
            <button onClick={() => setFilter('Pending')} className={`px-5 py-2.5 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${filter === 'Pending' ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-700'}`}>
                Unpaid Dues
            </button>
        </div>
      </div>

      {isCurrentSessionLocked && (
          <div className="p-4 sm:p-5 bg-amber-50 border-2 border-amber-300 rounded-2xl flex items-center justify-between gap-3 text-amber-900 shadow-sm animate-fade-in z-10 relative">
              <span className="flex items-center gap-2.5 font-bold text-sm">
                  <span className="text-xl">🔒</span>
                  <span>Session {selectedSession} is locked. Approvals and rejections are disabled in read-only audit mode.</span>
              </span>
              <span className="text-[10px] uppercase tracking-wider bg-amber-200/70 text-amber-900 px-3 py-1 rounded-lg font-black shrink-0">
                  Read-Only Audit
              </span>
          </div>
      )}

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative z-10">
          {loading ? (
              <div className="p-20 text-center flex flex-col items-center justify-center">
                  <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div>
                  <p className="text-emerald-700 font-bold animate-pulse">Scanning secure ledger...</p>
              </div>
          ) : filteredInvoices.length === 0 ? (
              <div className="p-16 text-center border-2 border-dashed border-slate-100 m-6 rounded-3xl bg-slate-50">
                  <div className="w-20 h-20 bg-white shadow-sm border border-slate-200 rounded-full flex items-center justify-center text-4xl mx-auto mb-4 grayscale opacity-50">📭</div>
                  <h3 className="text-xl font-black text-slate-700">No records found</h3>
                  <p className="text-slate-500 font-medium mt-2">There are currently no invoices in the "{filter}" status for your students.</p>
              </div>
          ) : (
              <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse whitespace-nowrap">
                      <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                              <th className="p-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">Student Info</th>
                              <th className="p-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">Fee Description</th>
                              <th className="p-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">Amount</th>
                              <th className="p-5 text-[11px] font-black text-slate-400 uppercase tracking-widest">Payment Trace</th>
                              <th className="p-5 text-[11px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {filteredInvoices.map((invoice, idx) => (
                              <tr key={`verify-${invoice.id}-${idx}`} className="hover:bg-slate-50/50 transition-colors group">
                                  <td className="p-5">
                                      <p className="font-black text-slate-900 text-base">{invoice.student_name}</p>
                                      <p className="text-xs text-slate-500 font-mono mt-1 bg-slate-100 px-2 py-0.5 rounded w-max">{invoice.registration_no}</p>
                                      <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mt-1.5 flex gap-1">
                                        <span>🎯</span> {invoice.course_name}
                                      </p>
                                  </td>
                                  <td className="p-5">
                                      <p className="font-bold text-slate-800">{invoice.fee_category}</p>
                                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">
                                        Due: {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : 'N/A'}
                                      </p>
                                  </td>
                                  <td className="p-5">
                                      <p className="text-xl font-black text-emerald-700">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                      <span className="inline-block mt-1 px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-600 text-[9px] font-black rounded uppercase tracking-widest">
                                          {invoice.payment_method || 'Online'}
                                      </span>
                                  </td>
                                  <td className="p-5">
                                      {filter === 'Processing' ? (
                                          <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl max-w-xs whitespace-normal shadow-sm">
                                              <p className="text-[9px] font-black text-amber-700 uppercase tracking-widest mb-1">Student Provided Trace ID</p>
                                              <p className="text-sm font-mono text-amber-900 font-bold break-all">{invoice.transaction_id || 'No details provided'}</p>
                                          </div>
                                      ) : filter === 'Paid' ? (
                                          <div className="flex flex-col gap-1">
                                              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Approved On</span>
                                              <span className="text-sm font-bold text-slate-700">{new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</span>
                                          </div>
                                      ) : (
                                          <span className="bg-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg">Awaiting Student</span>
                                      )}
                                  </td>
                                  <td className="p-5 text-right align-middle">
                                      {filter === 'Processing' ? (
                                          isCurrentSessionLocked ? (
                                              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold shadow-xs">
                                                  <span>🔒</span> Locked (Audit Only)
                                              </span>
                                          ) : (
                                          <div className="flex items-center gap-2 justify-end">
                                              <button 
                                                  onClick={() => handleRejectPayment(invoice.id)}
                                                  disabled={rejectingId === invoice.id || approvingId === invoice.id}
                                                  className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-sm font-bold py-3 px-4 rounded-xl shadow-sm hover:shadow-md transition-all disabled:opacity-50 flex items-center gap-1"
                                              >
                                                  {rejectingId === invoice.id ? <span className="animate-pulse">...</span> : '✖ Reject'}
                                              </button>
                                              
                                              <button 
                                                  onClick={() => handleApprovePayment(invoice.id)}
                                                  disabled={approvingId === invoice.id || rejectingId === invoice.id}
                                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black py-3 px-5 rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 flex items-center gap-2"
                                              >
                                                  {approvingId === invoice.id ? (
                                                      <span className="animate-pulse">Approving...</span>
                                                  ) : (
                                                      <><span>✓</span> Verify & Approve</>
                                                  )}
                                              </button>
                                          </div>
                                          )
                                      ) : filter === 'Paid' ? (
                                          <span className="text-emerald-700 font-black text-xs bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl flex items-center gap-1.5 w-max ml-auto shadow-sm uppercase tracking-widest">
                                              <span className="text-base">✓</span> Verified
                                          </span>
                                      ) : (
                                          <span className="text-slate-400 font-bold text-sm italic">No action needed</span>
                                      )}
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          )}
      </div>
    </div>
  );
}