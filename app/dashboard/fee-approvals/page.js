"use client";
import React, { useState, useEffect } from 'react';

export default function FeeManagementDashboard() {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null); // <-- NEW STATE FOR REJECT
  const [filter, setFilter] = useState('Processing'); // 'Processing', 'Paid', 'Pending'

  useEffect(() => {
    fetchInvoices();
  }, [filter]);

  const fetchInvoices = async () => {
    setLoading(true);
    try {
      const studentsRes = await fetch('http://localhost:5000/api/students');
      const studentsData = await studentsRes.json();
      
      let allInvoices = [];
      
      for (const student of studentsData) {
          const invRes = await fetch(`http://localhost:5000/api/invoices/${student.registration_no}`);
          if (invRes.ok) {
              const invData = await invRes.json();
              const enrichedInvoices = invData.map(inv => ({
                  ...inv,
                  student_name: student.name,
                  school_name: student.school_name || student.school_code
              }));
              allInvoices = [...allInvoices, ...enrichedInvoices];
          }
      }
      
      allInvoices.sort((a, b) => new Date(b.id) - new Date(a.id));
      setInvoices(allInvoices);
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePayment = async (invoiceId) => {
      if(!confirm("Are you sure you have verified this payment in your bank account? This will send an official receipt to the student.")) return;
      
      setApprovingId(invoiceId);
      try {
          const res = await fetch(`http://localhost:5000/api/invoices/${invoiceId}/approve`, {
              method: 'PUT'
          });
          
          if (res.ok) {
              fetchInvoices();
          } else {
              alert("Failed to approve payment. Please check server logs.");
          }
      } catch (err) {
          console.error(err);
          alert("Network error.");
      } finally {
          setApprovingId(null);
      }
  };

  // --- NEW: REJECT PAYMENT FUNCTION ---
  const handleRejectPayment = async (invoiceId) => {
      if(!confirm("Are you sure you want to REJECT this payment? The fee will be sent back to the student's portal as 'Unpaid Dues'.")) return;
      
      setRejectingId(invoiceId);
      try {
          const res = await fetch(`http://localhost:5000/api/invoices/${invoiceId}/reject`, {
              method: 'PUT'
          });
          
          if (res.ok) {
              fetchInvoices();
          } else {
              alert("Failed to reject payment. Please check server logs.");
          }
      } catch (err) {
          console.error(err);
          alert("Network error.");
      } finally {
          setRejectingId(null);
      }
  };

  const filteredInvoices = invoices.filter(inv => inv.status === filter);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Fee Verification & Approvals</h2>
          <p className="text-sm text-slate-500 mt-1">Verify manual payments (UPI/Bank) and issue official receipts.</p>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-xl overflow-x-auto">
            <button 
                onClick={() => setFilter('Processing')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${filter === 'Processing' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Needs Verification ({invoices.filter(i => i.status === 'Processing').length})
            </button>
            <button 
                onClick={() => setFilter('Paid')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${filter === 'Paid' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Approved & Paid
            </button>
            <button 
                onClick={() => setFilter('Pending')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${filter === 'Pending' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Unpaid Dues
            </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          {loading ? (
              <div className="p-12 text-center text-slate-400 font-bold animate-pulse">
                  Scanning network for fee data...
              </div>
          ) : filteredInvoices.length === 0 ? (
              <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-2xl mx-auto mb-4">📋</div>
                  <h3 className="text-lg font-bold text-slate-700">No records found</h3>
                  <p className="text-slate-500 text-sm mt-1">There are currently no invoices in the "{filter}" status.</p>
              </div>
          ) : (
              <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse whitespace-nowrap">
                      <thead>
                          <tr className="bg-slate-50 border-b border-slate-200">
                              <th className="p-4 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Student Info</th>
                              <th className="p-4 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Fee Description</th>
                              <th className="p-4 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Amount</th>
                              <th className="p-4 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Verification Clue</th>
                              <th className="p-4 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest text-right">Action</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {filteredInvoices.map(invoice => (
                              <tr key={invoice.id} className="hover:bg-slate-50/50 transition-colors group">
                                  <td className="p-4">
                                      <p className="font-bold text-slate-900">{invoice.student_name}</p>
                                      <p className="text-xs text-slate-500 font-mono mt-0.5">{invoice.registration_no}</p>
                                      <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-1">{invoice.school_name}</p>
                                  </td>
                                  <td className="p-4">
                                      <p className="font-bold text-slate-800">{invoice.fee_category}</p>
                                      <p className="text-xs text-slate-500 mt-0.5">Due: {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-IN') : 'N/A'}</p>
                                  </td>
                                  <td className="p-4">
                                      <p className="text-lg font-black text-slate-900">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                      <span className="inline-block mt-1 px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded uppercase">
                                          {invoice.payment_method || 'Online'}
                                      </span>
                                  </td>
                                  <td className="p-4">
                                      {filter === 'Processing' ? (
                                          <div className="bg-orange-50 border border-orange-100 p-2.5 rounded-lg max-w-xs whitespace-normal">
                                              <p className="text-[10px] font-bold text-orange-800 uppercase tracking-wider mb-1">Student Note</p>
                                              <p className="text-sm font-mono text-orange-900 font-semibold">{invoice.transaction_id || 'No details provided'}</p>
                                          </div>
                                      ) : filter === 'Paid' ? (
                                          <p className="text-xs text-slate-500">Paid on: {new Date(invoice.paid_on).toLocaleDateString('en-IN')}</p>
                                      ) : (
                                          <p className="text-xs text-slate-400 italic">Awaiting payment</p>
                                      )}
                                  </td>
                                  <td className="p-4 text-right align-middle">
                                      {filter === 'Processing' ? (
                                          <div className="flex items-center gap-2 justify-end">
                                              {/* NEW REJECT BUTTON */}
                                              <button 
                                                  onClick={() => handleRejectPayment(invoice.id)}
                                                  disabled={rejectingId === invoice.id || approvingId === invoice.id}
                                                  className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-sm font-bold py-2 px-3 rounded-lg shadow-sm transition-colors disabled:opacity-50 flex items-center gap-1"
                                              >
                                                  {rejectingId === invoice.id ? '...' : '✖ Reject'}
                                              </button>
                                              
                                              <button 
                                                  onClick={() => handleApprovePayment(invoice.id)}
                                                  disabled={approvingId === invoice.id || rejectingId === invoice.id}
                                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2 px-4 rounded-lg shadow-sm transition-colors disabled:opacity-50 flex items-center gap-2"
                                              >
                                                  {approvingId === invoice.id ? 'Approving...' : (
                                                      <><span className="text-lg leading-none">✓</span> Verify</>
                                                  )}
                                              </button>
                                          </div>
                                      ) : filter === 'Paid' ? (
                                          <span className="text-emerald-600 font-bold text-sm bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">✓ Verified</span>
                                      ) : (
                                          <button className="text-blue-600 hover:text-blue-800 text-sm font-bold bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-lg transition-colors">Send Reminder</button>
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