"use client";
import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function AdminStudentProfile() {
  const params = useParams();
  const router = useRouter();
  const studentId = params.id;

  const [student, setStudent] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    fetchStudentData();
  }, [studentId]);

  const fetchStudentData = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/students');
          if (res.ok) {
              const data = await res.json();
              const foundStudent = data.find(s => s.id.toString() === studentId);
              setStudent(foundStudent);
              
              if (foundStudent) {
                  // Fetch their invoices too!
                  const invRes = await fetch(`http://localhost:5000/api/invoices/${foundStudent.registration_no}`);
                  if (invRes.ok) setInvoices(await invRes.json());
              }
          }
      } catch (err) {
          console.error("Failed to load student", err);
      } finally {
          setLoading(false);
      }
  };

  const handleMarkPaidCash = async (invoiceId, amount, category) => {
      if(!window.confirm(`Mark ${category} (₹${amount}) as PAID via CASH at the school office?`)) return;
      
      setProcessingId(invoiceId);
      
      try {
          const res = await fetch(`http://localhost:5000/api/invoices/${invoiceId}/pay`, { 
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ method: 'Cash (School Office)' }) // Tells backend it was offline
          });
          
          if (res.ok) {
              alert("Payment marked as successful!");
              fetchStudentData(); // Refresh the data
          } else {
              alert("Failed to update payment status.");
          }
      } catch(err) {
          alert("Network error.");
      } finally {
          setProcessingId(null);
      }
  };

  if (loading) {
      return (
        <div className="min-h-[80vh] flex flex-col items-center justify-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-4"></div>
            <p className="font-bold text-gray-500 tracking-wide">Loading Profile & Financials...</p>
        </div>
      );
  }

  if (!student) {
      return (
          <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
              <span className="text-6xl mb-4">📭</span>
              <h1 className="text-2xl font-bold text-gray-800">Student Not Found</h1>
              <button onClick={() => router.push('/dashboard/students')} className="mt-6 bg-blue-600 text-white px-6 py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors">Go Back</button>
          </div>
      );
  }

  const getImageUrl = (path) => path ? `http://localhost:5000/api${path}` : null;
  const isPdf = (path) => path && path.toLowerCase().endsWith('.pdf');
  const formattedDob = student.dob ? new Date(student.dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Not Provided';

  const pendingInvoices = invoices.filter(inv => inv.status === 'Pending');
  const paidInvoices = invoices.filter(inv => inv.status === 'Paid');

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-12 font-sans">
      
      {/* Sleek Top Navigation */}
      <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-4">
              <button onClick={() => router.push('/dashboard/students')} className="w-10 h-10 flex items-center justify-center bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-full font-bold transition-colors">
                  ←
              </button>
              <div>
                  <h1 className="text-lg font-extrabold text-gray-900 leading-tight">Student Directory</h1>
                  <p className="text-xs font-medium text-gray-500">Viewing Student Profile & Financials</p>
              </div>
          </div>
      </div>

      {/* PREMIUM HERO CARD */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden relative">
          <div className="h-24 bg-gradient-to-r from-[#0f172a] to-[#1e3a8a] w-full absolute top-0 left-0 z-0"></div>
          <div className="relative z-10 px-6 sm:px-10 pt-12 pb-8 flex flex-col sm:flex-row items-center sm:items-end gap-6 sm:gap-8 text-center sm:text-left">
              <div className="w-36 h-36 rounded-full border-4 border-white shadow-lg bg-white overflow-hidden flex-shrink-0 relative group">
                  {student.photo_path || student.photo_url ? (
                      <img src={getImageUrl(student.photo_path || student.photo_url)} alt="Student" className="w-full h-full object-cover" onError={(e) => { e.target.onerror = null; e.target.src = "https://via.placeholder.com/150"; }} />
                  ) : (
                      <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-gray-400 text-5xl">👤</div>
                  )}
              </div>
              <div className="flex-1 pb-2">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-2">
                      <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">{student.name}</h1>
                      <span className="inline-flex items-center justify-center px-3 py-1 bg-green-100 text-green-700 text-xs font-bold uppercase tracking-wider rounded-full border border-green-200">
                          {student.status || 'Active'}
                      </span>
                  </div>
                  <p className="text-gray-500 font-medium text-lg flex items-center justify-center sm:justify-start gap-2">
                      <span className="text-xl">🏫</span> {student.school_name || student.school_code}
                  </p>
              </div>
              <div className="pb-2">
                  <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 text-center shadow-inner min-w-[160px]">
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Registration No.</p>
                      <p className="text-lg font-mono font-extrabold text-blue-700">{student.registration_no}</p>
                  </div>
              </div>
          </div>
      </div>

      {/* ADMIN INVOICE MANAGEMENT SECTION */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-blue-50 border-b border-blue-100 p-6 flex items-center gap-3">
              <span className="text-2xl">💰</span>
              <h3 className="text-xl font-extrabold text-blue-900">Fee Collection & Invoices</h3>
          </div>
          
          <div className="p-6">
              {invoices.length === 0 ? (
                  <p className="text-gray-500 italic text-center">No invoices generated for this student yet.</p>
              ) : (
                  <div className="space-y-6">
                      
                      {/* Pending Invoices */}
                      {pendingInvoices.length > 0 && (
                          <div>
                              <h4 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3 border-b pb-2">Pending Dues</h4>
                              <div className="space-y-3">
                                  {pendingInvoices.map(inv => (
                                      <div key={inv.id} className="flex flex-col sm:flex-row justify-between items-center bg-white border border-red-200 rounded-xl p-4 shadow-sm">
                                          <div>
                                              <p className="font-extrabold text-gray-900">{inv.fee_category}</p>
                                              <p className="text-xs font-bold text-red-500 mt-1">Due: {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : 'Immediate'}</p>
                                          </div>
                                          <div className="flex items-center gap-6 mt-4 sm:mt-0">
                                              <span className="text-xl font-extrabold text-gray-900">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</span>
                                              <button 
                                                  onClick={() => handleMarkPaidCash(inv.id, inv.amount, inv.fee_category)}
                                                  disabled={processingId === inv.id}
                                                  className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg shadow-sm transition-colors text-sm"
                                              >
                                                  {processingId === inv.id ? 'Processing...' : 'Mark Paid (Cash)'}
                                              </button>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}

                      {/* Paid Invoices */}
                      {paidInvoices.length > 0 && (
                          <div className="pt-4">
                              <h4 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3 border-b pb-2">Payment History</h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {paidInvoices.map(inv => (
                                      <div key={inv.id} className="bg-gray-50 border border-gray-200 rounded-xl p-4 flex justify-between items-center">
                                          <div>
                                              <p className="font-bold text-gray-800 text-sm">{inv.fee_category}</p>
                                              <p className="text-xs text-gray-500 mt-1">Method: <span className="font-semibold text-gray-700">{inv.payment_method || 'Online'}</span></p>
                                              <p className="text-[10px] text-green-600 font-bold mt-0.5">Paid on {new Date(inv.paid_on).toLocaleDateString('en-IN')}</p>
                                          </div>
                                          <span className="font-extrabold text-gray-900">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</span>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      )}

                  </div>
              )}
          </div>
      </div>

      {/* Details Grid (Academic/Personal/Family/Documents) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Academic Details */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-t-4 border-t-purple-600">
              <h3 className="text-lg font-extrabold text-purple-900 mb-6 flex items-center gap-2"><span>🎓</span> Academic Details</h3>
              <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-xs font-bold text-gray-400 uppercase">Stream</p>
                          <p className="text-sm font-bold text-blue-700">{student.stream || 'N/A'}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-xs font-bold text-gray-400 uppercase">Course / Class</p>
                          <p className="text-sm font-bold text-purple-700">{student.class_grade || 'N/A'}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-xs font-bold text-gray-400 uppercase">Enrollment No.</p>
                          <p className="text-sm font-bold text-gray-800">{student.enrollment_no || 'N/A'}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
                          <p className="text-xs font-bold text-gray-400 uppercase">Enrollment Status</p>
                          <p className="text-sm font-bold text-gray-800">{student.enrollment_status || 'N/A'}</p>
                      </div>
                  </div>
                  <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 mt-4">
                      <p className="text-xs font-bold text-orange-800 uppercase mb-1">Portal Login Password</p>
                      <p className="text-sm font-mono font-bold text-orange-900">{student.password || 'Not Set'}</p>
                  </div>
              </div>
          </div>

          {/* Personal Details */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-t-4 border-t-green-600">
              <h3 className="text-lg font-extrabold text-green-900 mb-6 flex items-center gap-2"><span>📋</span> Personal Details</h3>
              <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">DOB</p><p className="text-sm font-bold text-gray-800">{formattedDob}</p></div>
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Gender</p><p className="text-sm font-bold text-gray-800">{student.gender || 'N/A'}</p></div>
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Phone</p><p className="text-sm font-bold text-gray-800">{student.contact_phone || 'N/A'}</p></div>
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Email</p><p className="text-sm font-bold text-gray-800 truncate" title={student.email}>{student.email || 'N/A'}</p></div>
                  <div className="col-span-2"><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Address</p><p className="text-sm font-bold text-gray-800">{student.address || 'N/A'}</p></div>
              </div>
          </div>

          {/* Family Details */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-t-4 border-t-blue-500">
              <h3 className="text-lg font-extrabold text-blue-900 mb-6 flex items-center gap-2"><span>👨‍👩‍👧</span> Family Details</h3>
              <div className="grid grid-cols-2 gap-y-6 gap-x-4">
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Father's Name</p><p className="text-sm font-bold text-gray-800">{student.father_name || 'N/A'}</p></div>
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Father's Occupation</p><p className="text-sm font-bold text-gray-800">{student.father_occupation || 'N/A'}</p></div>
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Mother's Name</p><p className="text-sm font-bold text-gray-800">{student.mother_name || 'N/A'}</p></div>
                  <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Mother's Occupation</p><p className="text-sm font-bold text-gray-800">{student.mother_occupation || 'N/A'}</p></div>
              </div>
          </div>

          {/* Documents & System Info */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-t-4 border-t-red-500">
              <h3 className="text-lg font-extrabold text-red-900 mb-6 flex items-center gap-2"><span>📂</span> Documents & System Info</h3>
              <div className="space-y-5">
                  {/* Document Section */}
                  <div className="flex justify-between items-center border-b border-gray-100 pb-4">
                      <div>
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Age Proof Document</p>
                          <p className="text-sm font-bold text-gray-800">{student.age_proof_type || 'Not Specified'}</p>
                      </div>
                      {student.age_proof_url ? (
                          <a href={getImageUrl(student.age_proof_url)} target="_blank" rel="noopener noreferrer" className="px-4 py-2 bg-blue-50 text-blue-600 font-bold text-xs rounded-lg hover:bg-blue-100 transition-colors border border-blue-200">
                              {isPdf(student.age_proof_url) ? '📄 View PDF' : '🖼️ View Image'}
                          </a>
                      ) : (
                          <span className="text-xs font-bold text-gray-400 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg">Not Uploaded</span>
                      )}
                  </div>
                  {/* System & Wallet Data */}
                  <div className="grid grid-cols-2 gap-y-4 gap-x-4 pt-1">
                      <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Account Status</p>
                          <p className={`text-sm font-bold ${student.status === 'Dropped' ? 'text-red-600' : 'text-green-600'}`}>
                              {student.status || 'Active'}
                          </p>
                      </div>
                      <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Wallet Balance</p><p className="text-sm font-bold text-gray-800">₹{student.wallet_balance || '0.00'}</p></div>
                      <div className="col-span-2"><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Profile Created At</p><p className="text-sm font-bold text-gray-800">{student.created_at ? new Date(student.created_at).toLocaleString('en-IN') : 'N/A'}</p></div>
                  </div>
              </div>
          </div>

      </div>
    </div>
  );
}