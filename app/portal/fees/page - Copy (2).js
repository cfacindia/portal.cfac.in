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
      return () => window.removeEventListener('popstate', handleBackButton);
  }, [selectedInvoice]);

  const openPaymentModal = (invoice) => {
      setSelectedInvoice(invoice);
      window.history.pushState({ modal: 'open' }, '', window.location.pathname + '#pay');
  };

  const closePaymentModal = () => {
      setSelectedInvoice(null);
      if (window.location.hash === '#pay') {
          window.history.back(); 
      }
  };
  // ==========================================

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem('cfac_student');
    if (stored) {
        const parsed = JSON.parse(stored);
        setStudent(parsed);
        fetchData(parsed);
    } else {
        setLoading(false);
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
      setQrLoaded(false);
  }, [selectedInvoice]);

  const fetchData = async (studentData) => {
      try {
          const invRes = await fetch(`http://localhost:5000/api/invoices/${studentData.registration_no}`);
          const invData = await invRes.json();
          setInvoices(invData);

          const schRes = await fetch(`http://localhost:5000/api/schools/code/${studentData.school_code}`);
          const schData = await schRes.json();
          setSchool(schData);

      } catch(e) {
          console.error("Failed to fetch fee data.");
      } finally {
          setLoading(false);
      }
  };

  const handleAutomatedPayment = async () => {
      setPaymentProcessing(true);
      try {
          const orderRes = await fetch('http://localhost:5000/api/razorpay/create-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ invoice_id: selectedInvoice.id })
          });
          const orderData = await orderRes.json();

          if (!orderRes.ok) throw new Error(orderData.error || "Failed to create order");

          let absoluteLogoUrl = "https://cfac.in/logo2.png"; 
          if (school?.logo_url) {
              absoluteLogoUrl = school.logo_url.startsWith('http') 
                  ? school.logo_url 
                  : `http://localhost:5000/api${school.logo_url}`; 
          }

          const options = {
              key: orderData.public_token,			  
              amount: orderData.amount,
              currency: "INR",
              name: school.name,
              description: `Payment for ${selectedInvoice.fee_category}`,
              image: absoluteLogoUrl, 
              order_id: orderData.order_id,
              webview_intent: true,
              handler: async function (response) {
                  setPaymentProcessing(true);
                  try {
                      const verifyRes = await fetch('http://localhost:5000/api/razorpay/verify-payment', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                              razorpay_payment_id: response.razorpay_payment_id,
                              invoice_id: selectedInvoice.id
                          })
                      });
                      const verifyData = await verifyRes.json();
                      if (verifyRes.ok) {
                          setPaymentSuccess(true);
                          setTimeout(() => {
                              setPaymentSuccess(false);
                              closePaymentModal();
                              fetchData(student);
                          }, 3500);
                      } else {
                          alert(verifyData.error || "Verification failed");
                      }
                  } catch (err) {
                          alert("Error verifying payment.");
                  } finally {
                      setPaymentProcessing(false);
                  }
              },
              prefill: {
                  name: student.name,
                  email: student.email || "",
                  contact: student.contact_phone || ""
              },
              theme: { color: "#3b82f6" },
              modal: { ondismiss: () => setPaymentProcessing(false) }
          };

          const rzp = new window.Razorpay(options);
          rzp.on('payment.failed', function (response){
              alert("Payment failed: " + response.error.description);
              setPaymentProcessing(false);
          });
          rzp.open();

      } catch (err) {
          alert("Error initiating payment: " + err.message);
          setPaymentProcessing(false);
      }
  };

  const handleSubmitPaymentDetails = async (e) => {
      e.preventDefault();
      setPaymentProcessing(true);
      
      const cleanCategory = selectedInvoice?.fee_category.replace(/[^a-zA-Z0-9 ]/g, "").substring(0, 15);
      const magicNote = `${cleanCategory}-${student.registration_no}`;
      
      let verificationClue = "Online Gateway";
      if (school?.payment_mode === 'UPI') verificationClue = `Via Premium QR. Note: ${magicNote}`;

      try {
          const res = await fetch(`http://localhost:5000/api/invoices/${selectedInvoice.id}/pay`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  method: school?.payment_mode || 'UPI',
                  transaction_id: verificationClue 
              })
          });

          if (res.ok) {
              setPaymentSuccess(true);
              setTimeout(() => {
                  setPaymentSuccess(false);
                  closePaymentModal();
                  fetchData(student); 
              }, 3500);
          } else {
              const errData = await res.json();
              alert(`Server Error: ${errData.error || 'Failed to update database'}`);
          }
      } catch (err) {
          alert("Network Error: Could not connect to the server.");
      } finally {
          setPaymentProcessing(false);
      }
  };

  const copyUPI = () => {
      const upiId = school?.upi_id;
      if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(upiId).then(() => showCopied());
      } else {
          let textArea = document.createElement("textarea");
          textArea.value = upiId;
          textArea.style.position = "fixed";
          textArea.style.left = "-999999px";
          document.body.appendChild(textArea);
          textArea.focus();
          textArea.select();
          try {
              document.execCommand('copy');
              showCopied();
          } catch (err) {
              console.error('Fallback copy failed', err);
          }
          document.body.removeChild(textArea);
      }
  };

  const showCopied = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
  }

  const downloadBrandedQR = async (qrUrl) => {
      setQrDownloading(true);
      try {
          const response = await fetch(qrUrl);
          const blob = await response.blob();
          const imgUrl = window.URL.createObjectURL(blob);
          
          const img = new Image();
          img.src = imgUrl;
          await new Promise(resolve => img.onload = resolve);

          const canvas = document.createElement('canvas');
          canvas.width = 800;
          canvas.height = 1000;
          const ctx = canvas.getContext('2d');

          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(0, 0, 800, 1000);

          const grad = ctx.createLinearGradient(0, 0, 800, 0);
          grad.addColorStop(0, '#0f172a');
          grad.addColorStop(1, '#1e3a8a');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 800, 180);

          ctx.fillStyle = '#ffffff';
          ctx.font = '900 42px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText((school?.name || 'CFAC School').toUpperCase(), 400, 80);
          
          ctx.font = '600 24px sans-serif';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText('OFFICIAL DIGITAL FEE PAYMENT', 400, 130);

          ctx.fillStyle = '#0f172a';
          ctx.font = '900 72px sans-serif';
          ctx.fillText(`₹${parseFloat(selectedInvoice.amount).toLocaleString('en-IN')}`, 400, 290);
          
          ctx.fillStyle = '#3b82f6';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(selectedInvoice.fee_category.toUpperCase(), 400, 350);

          ctx.shadowColor = 'rgba(15, 23, 42, 0.15)';
          ctx.shadowBlur = 30;
          ctx.shadowOffsetY = 15;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.roundRect(180, 420, 440, 440, 24); 
          ctx.fill();
          
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
          
          ctx.drawImage(img, 200, 440, 400, 400);

          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(0, 900, 800, 100);
          
          ctx.fillStyle = '#047857';
          ctx.font = '800 28px sans-serif';
          ctx.fillText(`STUDENT ID: ${student.registration_no}`, 400, 960);

          const finalUrl = canvas.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = finalUrl;
          link.download = `Fee_QR_${student.registration_no}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(imgUrl);
          
      } catch (error) {
          alert('Failed to generate secure QR card. Please check internet connection.');
      } finally {
          setQrDownloading(false);
      }
  };

  const downloadReceipt = (invoice) => {
      const schoolName = school?.name || student.school_code;
      const schoolAddress = (school?.city && school?.state) ? `${school.city}, ${school.state}` : '';
      const schoolPhone = school?.contact_phone || '';
      const schoolEmail = school?.contact_email || '';
      const datePaid = new Date(invoice.paid_on).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
      const period = invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-IN', {month:'short', year:'numeric'}) : 'One-Time';
      
      const formattedAmount = parseFloat(invoice.amount).toLocaleString('en-IN');
      const formattedOriginal = invoice.original_amount ? parseFloat(invoice.original_amount).toLocaleString('en-IN') : null;
      const hasDiscount = invoice.original_amount && parseFloat(invoice.original_amount) > parseFloat(invoice.amount);

      let displayMethod = invoice.payment_method || 'Unknown';
      let displayRef = invoice.transaction_id || 'N/A';
      
      const transactionText = (invoice.transaction_id || '').toLowerCase();
      const methodText = (invoice.payment_method || '').toLowerCase();

      if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_')) {
          displayMethod = 'Online Gateway (Powered by Razorpay)';
          displayRef = invoice.transaction_id || 'Digital Txn';
      } else if (methodText === 'upi' || transactionText.includes('premium qr')) {
          displayMethod = 'UPI Digital Payment (Scanner)';
          displayRef = invoice.transaction_id || 'UPI Reference';
      } else {
          displayMethod = 'Cash (Paid in School Office)';
          displayRef = 'Counter Collection';
      }

      const html = `
          <!DOCTYPE html>
          <html>
          <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
              <title>${schoolName} - Fee Receipt</title>
              <style>
                  * { box-sizing: border-box; }
                  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 20px; margin: 0; color: #333; line-height: 1.6; background: #fff;}
                  .receipt-container { max-width: 800px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 40px; }
                  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #f1f5f9; padding-bottom: 25px; margin-bottom: 30px; }
                  .school-info h1 { margin: 0; font-size: 24px; color: #0f172a; text-transform: uppercase; font-weight: 900; letter-spacing: 0.5px; }
                  .school-info p { margin: 4px 0 0 0; font-size: 13px; color: #64748b; }
                  .receipt-title h2 { margin: 0; font-size: 20px; color: #3b82f6; text-transform: uppercase; letter-spacing: 2px; text-align: right; }
                  .receipt-title p { margin: 4px 0 0 0; font-size: 13px; color: #64748b; text-align: right; }
                  .info-grid { display: flex; justify-content: space-between; margin-bottom: 35px; gap: 20px; }
                  .info-box { background: #f8fafc; padding: 20px; border-radius: 10px; width: 48%; border: 1px solid #e2e8f0; }
                  .info-box h4 { margin: 0 0 10px 0; font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px; }
                  .info-box h3 { margin: 0 0 8px 0; font-size: 16px; color: #1e293b; }
                  .info-box p { margin: 0 0 4px 0; font-size: 13px; color: #475569; }
                  table { width: 100%; border-collapse: collapse; margin-bottom: 40px; }
                  th { background: #f8fafc; padding: 12px 10px; text-align: left; font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 2px solid #e2e8f0; }
                  th.right, td.right { text-align: right; }
                  th.center, td.center { text-align: center; }
                  td { padding: 15px 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; color: #1e293b; }
                  .total-row td { font-size: 15px; font-weight: bold; color: #0f172a; padding-top: 20px; border-bottom: none; text-transform: uppercase;}
                  .total-amount { font-size: 20px !important; color: #059669 !important; font-weight: 900 !important; }
                  .footer { position: relative; text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px dashed #e2e8f0; }
                  .stamp { position: absolute; right: 10px; top: -60px; border: 3px solid #10b981; color: #10b981; font-size: 18px; font-weight: 900; padding: 8px 16px; border-radius: 8px; transform: rotate(-12deg); opacity: 0.8; letter-spacing: 2px; }
                  .footer p { margin: 0; font-size: 11px; color: #94a3b8; }
                  
                  @media (max-width: 600px) {
                      body { padding: 10px; }
                      .receipt-container { padding: 20px; border: none; }
                      .header { flex-direction: column; text-align: center; gap: 15px; align-items: center; }
                      .receipt-title h2, .receipt-title p { text-align: center; }
                      .info-grid { flex-direction: column; gap: 15px; }
                      .info-box { width: 100%; }
                      .stamp { position: relative; top: 0; right: 0; display: inline-block; margin-bottom: 20px; transform: rotate(0); }
                      th, td { padding: 10px 5px; font-size: 12px; }
                      .total-amount { font-size: 16px !important; }
                  }
              </style>
          </head>
          <body>
              <div class="receipt-container">
                  <div class="header">
                      <div class="school-info">
                          <h1>${schoolName}</h1>
                          ${schoolAddress ? `<p>📍 ${schoolAddress}</p>` : ''}
                          ${schoolPhone || schoolEmail ? `<p>📞 ${schoolPhone} &nbsp;|&nbsp; ✉️ ${schoolEmail}</p>` : ''}
                      </div>
                      <div class="receipt-title">
                          <h2>FEE RECEIPT</h2>
                          <p>Date: <strong>${datePaid}</strong></p>
                          <p>Status: <strong style="color:#10b981;">PAID</strong></p>
                      </div>
                  </div>

                  <div class="info-grid">
                      <div class="info-box">
                          <h4>Billed To</h4>
                          <h3>${student.name}</h3>
                          <p>Registration No: <strong>${student.registration_no}</strong></p>
                          <p>Course/Grade: ${student.class_grade}</p>
                      </div>
                      <div class="info-box">
                          <h4>Payment Details</h4>
                          <p>Method: <strong>${displayMethod}</strong></p>
                          <p style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Reference: <span style="font-family: monospace;">${displayRef}</span></p>
                          <p style="margin-top: 10px; font-size: 12px; color: #10b981; font-weight: bold;">✓ Verified by Administration</p>
                      </div>
                  </div>

                  <table>
                      <thead><tr><th>Fee Description</th><th class="center">Period</th><th class="right">Amount</th></tr></thead>
                      <tbody>
                          <tr>
                              <td style="font-weight: 600;">${invoice.fee_category}</td>
                              <td class="center" style="color: #64748b;">${period}</td>
                              <td class="right" style="font-weight: bold;">
                                  ${hasDiscount ? `<span style="text-decoration: line-through; color: #94a3b8; font-size: 11px; display: block;">₹${formattedOriginal}</span>` : ''}
                                  ₹${formattedAmount}
                                  ${hasDiscount && invoice.concession_remarks ? `<span style="display: block; font-size: 10px; color: #d97706; margin-top: 4px; background: #fffbeb; padding: 2px 4px; border-radius: 4px;">${invoice.concession_remarks}</span>` : ''}
                              </td>
                          </tr>
                          <tr class="total-row"><td colspan="2" class="right" style="color: #64748b;">Total Amount Received</td><td class="right total-amount">₹${formattedAmount}</td></tr>
                      </tbody>
                  </table>

                  <div class="footer">
                      <div class="stamp">VERIFIED</div>
                      <p>This is a computer-generated official receipt and requires no physical signature.</p>
                      <p style="margin-top: 8px; font-size: 10px; color: #cbd5e1; text-transform: uppercase;">System powered by CFAC</p>
                  </div>
              </div>
          </body>
          </html>
      `;
      
      const finalHtml = html + '<script>window.onload = function() { setTimeout(() => window.print(), 500); }</script>';
      const blob = new Blob([finalHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-black animate-pulse uppercase tracking-widest text-sm">Syncing Ledger...</div>;
  if (!student) return <div className="p-8 text-center text-red-500 font-bold">Please log in to view fees.</div>;

  const now = new Date();
  const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const pendingInvoices = invoices.filter(inv => {
      if (inv.status !== 'Pending') return false;
      if (!inv.due_date) return true; 
      const dueDate = new Date(inv.due_date);
      return dueDate <= endOfCurrentMonth;
  });

  const processingInvoices = invoices.filter(i => i.status === 'Processing');
  const paidInvoices = invoices.filter(i => i.status === 'Paid');

  let liveFeatures = {};
  if (school && school.features_config) {
      try { liveFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config; } catch(e) {}
  }

  const cleanCategoryForUrl = selectedInvoice ? selectedInvoice.fee_category.replace(/[^a-zA-Z0-9 ]/g, "").substring(0, 15) : '';
  const magicNote = `${cleanCategoryForUrl}-${student.registration_no}`;
  const baseUpiParams = `pa=${school?.upi_id}&pn=${encodeURIComponent(school?.name || 'CFAC School')}&mc=8220&am=${selectedInvoice?.amount}&cu=INR&tn=${encodeURIComponent(magicNote)}`;
  const upiLink = `upi://pay?${baseUpiParams}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(upiLink)}&color=0f172a&margin=5`;

  const hasRazorpay = !!school?.razorpay_key;
  const hasUPI = !!school?.upi_id;
  const isCashOnly = !hasRazorpay && !hasUPI;

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUpModal {
            0% { transform: translateY(100%) scale(0.95); opacity: 0; }
            100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes shimmer {
            0% { background-position: -1000px 0; }
            100% { background-position: 1000px 0; }
        }
        .animate-modal-slide { 
            animation: slideUpModal 0.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards; 
        }
        .glass-panel {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
        }
        .shimmer-effect {
            background: linear-gradient(to right, #f1f5f9 4%, #e2e8f0 25%, #f1f5f9 36%);
            background-size: 1000px 100%;
            animation: shimmer 2s infinite linear;
        }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: #f8fafc; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}} />

      {/* HEADER */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                  <h2 className="text-3xl font-black tracking-tight">Fee Management</h2>
                  <p className="text-blue-200 mt-2 font-medium">Track and pay your current academic fees securely.</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/20 p-5 rounded-2xl text-center min-w-[200px] shadow-sm">
                  <p className="text-xs uppercase tracking-widest text-blue-200 font-bold mb-1">Current Outstanding</p>
                  <p className="text-3xl font-black text-white">
                      ₹{pendingInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0).toLocaleString('en-IN')}
                  </p>
              </div>
          </div>
      </div>

      {/* PENDING DUES */}
      <div>
          <h3 className="text-lg font-extrabold text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-3">
              <span className="bg-red-100 text-red-600 p-2 rounded-xl text-xl shadow-sm">⚠️</span> Action Required
          </h3>
          
          {pendingInvoices.length === 0 && processingInvoices.length === 0 ? (
              <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-3xl text-center shadow-sm">
                  <div className="text-4xl mb-3">🎉</div>
                  <h4 className="text-xl font-bold text-emerald-800">You are all caught up!</h4>
                  <p className="text-emerald-600 mt-1 font-medium">No pending fees for this month.</p>
              </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {pendingInvoices.map(invoice => (
                      <div key={invoice.id} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-red-100 relative overflow-hidden group hover:shadow-md transition-shadow">
                          <div className="absolute top-0 left-0 w-2 h-full bg-red-500"></div>
                          <div className="flex justify-between items-start mb-6">
                              <div>
                                  <span className="bg-red-50 text-red-600 text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-wider mb-3 inline-block shadow-sm">Due Now</span>
                                  <h4 className="text-xl font-bold text-slate-900 leading-tight">{invoice.fee_category}</h4>
                                  <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">
                                      Due: {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : 'Immediate'}
                                  </p>
                              </div>
                              <div className="text-right">
                                  {invoice.original_amount && parseFloat(invoice.original_amount) > parseFloat(invoice.amount) ? (
                                      <>
                                          <p className="text-sm font-bold text-slate-400 line-through">₹{parseFloat(invoice.original_amount).toLocaleString('en-IN')}</p>
                                          <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none mt-0.5">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                          {invoice.concession_remarks && <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mt-1.5 bg-amber-50 px-2 py-0.5 rounded text-right border border-amber-100">{invoice.concession_remarks}</p>}
                                      </>
                                  ) : (
                                      <p className="text-3xl font-black text-slate-900 tracking-tighter">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                  )}
                              </div>
                          </div>
                          
                          {liveFeatures?.student_portal_fees?.allow_online_payments ? (
                              <button 
                                onClick={() => openPaymentModal(invoice)}
                                className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 tracking-wide"
                              >
                                  Pay Now Securely
                              </button>
                          ) : (
                              <div className="w-full bg-slate-50 text-slate-500 text-center py-3.5 rounded-xl border border-slate-200 shadow-inner">
                                  <p className="text-sm font-black text-slate-700">Online Payments Paused</p>
                                  <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5">Please pay at the school counter</p>
                              </div>
                          )}
                      </div>
                  ))}

                  {processingInvoices.map(invoice => (
                      <div key={invoice.id} className="bg-amber-50 rounded-3xl p-6 md:p-8 shadow-sm border border-amber-200 relative overflow-hidden opacity-90">
                          <div className="absolute top-0 left-0 w-2 h-full bg-amber-500"></div>
                          <div className="flex justify-between items-start mb-6">
                              <div>
                                  <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-wider mb-3 inline-flex items-center gap-1 shadow-sm">
                                      ⏳ Verification in Progress
                                  </span>
                                  <h4 className="text-xl font-bold text-slate-900 leading-tight">{invoice.fee_category}</h4>
                                  <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">Status: Awaiting Admin Approval</p>
                              </div>
                              <div className="text-right">
                                  {invoice.original_amount && parseFloat(invoice.original_amount) > parseFloat(invoice.amount) ? (
                                      <>
                                          <p className="text-sm font-bold text-slate-400 line-through">₹{parseFloat(invoice.original_amount).toLocaleString('en-IN')}</p>
                                          <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none mt-0.5">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                          {invoice.concession_remarks && <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mt-1.5 bg-amber-100/50 px-2 py-0.5 rounded text-right border border-amber-200/50">{invoice.concession_remarks}</p>}
                                      </>
                                  ) : (
                                      <p className="text-3xl font-black text-slate-900 tracking-tighter">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                  )}
                              </div>
                          </div>
                          <button disabled className="w-full bg-amber-200 text-amber-800 font-black py-4 rounded-xl cursor-not-allowed">
                              Payment Under Review
                          </button>
                      </div>
                  ))}
              </div>
          )}
      </div>

      {/* PAST PAYMENTS */}
      <div className="pt-4">
          <h3 className="text-lg font-extrabold text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-3">
              <span className="bg-emerald-100 text-emerald-600 p-2 rounded-xl text-xl shadow-sm">📜</span> Payment History
          </h3>
          
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
              {paidInvoices.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-bold">No past payments found.</div>
              ) : (
                  <>
                      {/* DESKTOP TABLE VIEW */}
                      <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse whitespace-nowrap">
                              <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200">
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">Description</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">Amount</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">Date Paid</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">Status</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest text-right">Receipt</th>
                                  </tr>
                              </thead>
                              <tbody>
                                  {paidInvoices.map(invoice => (
                                      <tr key={invoice.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                          <td className="p-5 font-bold text-slate-800">{invoice.fee_category}</td>
                                          <td className="p-5">
                                              {invoice.original_amount && parseFloat(invoice.original_amount) > parseFloat(invoice.amount) ? (
                                                  <div>
                                                      <span className="text-[11px] font-bold text-slate-400 line-through block">₹{parseFloat(invoice.original_amount).toLocaleString('en-IN')}</span>
                                                      <span className="font-black text-emerald-600 text-lg">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</span>
                                                      {invoice.concession_remarks && <span className="block text-[9px] font-black text-amber-600 uppercase tracking-widest mt-1 bg-amber-50 px-1.5 py-0.5 rounded w-max border border-amber-100">{invoice.concession_remarks}</span>}
                                                  </div>
                                              ) : (
                                                  <span className="font-black text-emerald-600 text-lg">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</span>
                                              )}
                                          </td>
                                          <td className="p-5 text-sm font-bold text-slate-500">{new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</td>
                                          <td className="p-5">
                                              <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black px-3 py-1.5 rounded-lg flex items-center w-max gap-1 uppercase tracking-widest">
                                                  ✓ Verified
                                              </span>
                                          </td>
                                          <td className="p-5 text-right">
                                              <button onClick={() => downloadReceipt(invoice)} className="bg-white border border-slate-200 text-slate-600 font-bold text-xs px-4 py-2.5 rounded-xl hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-all shadow-sm">
                                                  Print PDF
                                              </button>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>

                      {/* MOBILE CARD VIEW */}
                      <div className="md:hidden flex flex-col divide-y divide-slate-100">
                          {paidInvoices.map(invoice => (
                              <div key={invoice.id} className="p-5 flex flex-col gap-4 hover:bg-slate-50 transition-colors">
                                  <div className="flex justify-between items-start">
                                      <div>
                                          <p className="font-bold text-slate-900 text-base">{invoice.fee_category}</p>
                                          <p className="text-[10px] font-black text-slate-400 mt-1 uppercase tracking-widest">
                                              Paid: {new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                          </p>
                                      </div>
                                      <div className="text-right">
                                          {invoice.original_amount && parseFloat(invoice.original_amount) > parseFloat(invoice.amount) ? (
                                              <>
                                                  <p className="text-[11px] font-bold text-slate-400 line-through">₹{parseFloat(invoice.original_amount).toLocaleString('en-IN')}</p>
                                                  <p className="font-black text-emerald-600 text-xl tracking-tighter leading-none mt-0.5">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                                  {invoice.concession_remarks && <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mt-1 bg-amber-50 px-1.5 py-0.5 rounded text-right border border-amber-100">{invoice.concession_remarks}</p>}
                                              </>
                                          ) : (
                                              <p className="font-black text-emerald-600 text-xl tracking-tighter">₹{parseFloat(invoice.amount).toLocaleString('en-IN')}</p>
                                          )}
                                      </div>
                                  </div>
                                  <div className="flex justify-between items-center bg-slate-50 p-2 pl-3 rounded-xl border border-slate-100">
                                      <span className="text-emerald-600 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                                          <span className="text-sm">✓</span> Verified
                                      </span>
                                      <button onClick={() => downloadReceipt(invoice)} className="bg-white border border-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-lg hover:text-blue-600 shadow-sm">
                                          Download PDF
                                      </button>
                                  </div>
                              </div>
                          ))}
                      </div>
                  </>
              )}
          </div>
      </div>

      {/* ========================================================================= */}
      {/* PREMIUM GLASSMORPHISM QR / PAYMENT MODAL WITH ANIMATIONS                  */}
      {/* ========================================================================= */}
      {mounted && selectedInvoice && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-md p-0 sm:p-4">
              
              <div className="glass-panel w-full max-w-md mx-auto rounded-t-[2.5rem] sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] animate-modal-slide overflow-hidden border border-white/40 relative">
                  
                  {/* Header */}
                  <div className="p-5 border-b border-slate-200/50 shrink-0 relative flex justify-between items-center bg-white/40">
                      <div className="absolute top-2.5 left-1/2 transform -translate-x-1/2 w-12 h-1.5 bg-slate-300/80 rounded-full sm:hidden"></div>
                      <h3 className="text-lg font-black text-slate-900 mt-2 sm:mt-0 tracking-tight">
                          {hasRazorpay ? 'Secure Checkout' : hasUPI ? 'Scan & Pay' : 'Fee Details'}
                      </h3>
                      <button onClick={closePaymentModal} className="text-slate-400 hover:text-slate-800 text-2xl mt-2 sm:mt-0 font-black active:scale-90 transition-transform">&times;</button>
                  </div>

                  {/* Scrollable Body */}
                  <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                      
                      {paymentSuccess ? (
                          <div className="text-center py-8">
                              <div className="w-24 h-24 bg-gradient-to-tr from-emerald-100 to-emerald-50 text-emerald-500 rounded-full flex items-center justify-center text-5xl mx-auto mb-6 shadow-inner animate-bounce border border-emerald-200">✓</div>
                              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Payment Logged!</h3>
                              <p className="text-slate-500 mt-3 text-sm font-medium leading-relaxed px-2">Your payment details have been securely recorded. Administration will issue your receipt shortly.</p>
                          </div>
                      ) : (
                          <div className="space-y-6 text-center">
                              
                              {/* Shiny Amount Card */}
                              <div className="bg-gradient-to-b from-blue-50 to-white p-5 rounded-3xl border border-blue-100 shadow-sm relative overflow-hidden">
                                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-indigo-500"></div>
                                  <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1.5">{selectedInvoice.fee_category}</p>
                                  
                                  {selectedInvoice.original_amount && parseFloat(selectedInvoice.original_amount) > parseFloat(selectedInvoice.amount) ? (
                                      <>
                                          <p className="text-sm font-bold text-slate-400 line-through mb-1">₹{parseFloat(selectedInvoice.original_amount).toLocaleString('en-IN')}</p>
                                          <p className="text-5xl font-black text-slate-900 tracking-tighter drop-shadow-sm leading-none">₹{parseFloat(selectedInvoice.amount).toLocaleString('en-IN')}</p>
                                          {selectedInvoice.concession_remarks && <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mt-3 bg-amber-50 px-2 py-1 rounded inline-block border border-amber-100">{selectedInvoice.concession_remarks}</p>}
                                      </>
                                  ) : (
                                      <p className="text-5xl font-black text-slate-900 tracking-tighter drop-shadow-sm">₹{parseFloat(selectedInvoice.amount).toLocaleString('en-IN')}</p>
                                  )}
                              </div>

                              {/* CONDITIONAL RENDER: RAZORPAY VS UPI VS CASH ONLY */}
                              {hasRazorpay ? (
                                  <div className="mt-8 mb-4 relative group">
                                      <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 rounded-2xl blur-md opacity-40 group-hover:opacity-75 transition duration-500 animate-pulse"></div>
                                      
                                      <button 
                                          onClick={handleAutomatedPayment}
                                          disabled={paymentProcessing}
                                          className="relative w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-700 p-4 rounded-2xl transition-all active:scale-95 group overflow-hidden shadow-xl"
                                      >
                                          <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white/10 opacity-20 group-hover:animate-[shimmer_1.5s_infinite]"></div>

                                          <div className="flex items-center gap-4">
                                              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 w-12 h-12 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.6)] border border-white/20 text-white text-2xl font-black group-hover:scale-110 group-hover:rotate-[360deg] transition-all duration-700">
                                                  {paymentProcessing ? '⏳' : <span className="animate-pulse drop-shadow-lg">₹</span>}
                                              </div>
                                              
                                              <div className="text-left">
                                                  <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-0.5 flex items-center gap-1.5">
                                                      <span className="relative flex h-2 w-2">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                                      </span>
                                                      UPI, Cards, Wallets & More
                                                  </p>
                                                  <p className="text-lg font-black text-white tracking-wide">
                                                      {paymentProcessing ? 'Opening Gateway...' : 'Pay Online Instantly'}
                                                  </p>
                                              </div>
                                          </div>
                                          
                                          <div className="text-slate-400 group-hover:text-white group-hover:translate-x-1 transition-all mr-2">
                                              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                                          </div>
                                      </button>
                                      
                                      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 mt-5 text-[11px] text-slate-600 font-black uppercase tracking-widest relative z-10">
                                          <span className="flex items-center gap-1.5"><span className="text-emerald-500 text-base">✓</span> 100% Secure</span>
                                          <span className="text-slate-300 hidden sm:inline">•</span>
                                          <span className="flex items-center gap-1.5"><span className="text-blue-500 text-base">⚡</span> Instant Digital Receipt</span>
                                      </div>
                                  </div>
                              ) : hasUPI ? (
                                  <>
                                      <div className="relative mx-auto inline-block p-4 bg-white rounded-[2rem] shadow-[0_10px_40px_rgba(15,23,42,0.08)] border border-slate-100 group">
                                          {!qrLoaded && (
                                              <div className="absolute inset-4 shimmer-effect rounded-2xl z-10 flex items-center justify-center">
                                                  <div className="w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full animate-spin"></div>
                                              </div>
                                          )}
                                          <img 
                                              src={qrCodeUrl} 
                                              alt="UPI QR" 
                                              onLoad={() => setQrLoaded(true)}
                                              className={`w-48 h-48 sm:w-56 sm:h-56 rounded-xl transition-opacity duration-500 relative z-20 ${qrLoaded ? 'opacity-100' : 'opacity-0'}`} 
                                          />
                                          <div className="absolute inset-0 border-[3px] border-blue-400/30 rounded-[2rem] pointer-events-none scale-[1.03] transition-transform duration-500 group-hover:scale-100 group-hover:border-blue-500/50"></div>
                                      </div>

                                      <div className="grid grid-cols-2 gap-4">
                                          <button onClick={copyUPI} type="button" className={`flex flex-col items-center justify-center p-3.5 rounded-2xl border ${copied ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'} transition-all shadow-sm active:scale-95 group`}>
                                              <span className="text-2xl mb-1.5 transition-transform group-hover:-translate-y-1">{copied ? '✓' : '📋'}</span>
                                              <span className="text-[10px] font-black uppercase tracking-widest">{copied ? 'Copied!' : 'Copy UPI ID'}</span>
                                          </button>
                                          <button onClick={() => downloadBrandedQR(qrCodeUrl)} disabled={qrDownloading || !qrLoaded} type="button" className="flex flex-col items-center justify-center p-3.5 rounded-2xl border bg-white border-slate-200 text-slate-700 hover:bg-slate-50 transition-all shadow-sm active:scale-95 disabled:opacity-50 group">
                                              <span className="text-2xl mb-1.5 transition-transform group-hover:-translate-y-1">{qrDownloading ? '⏳' : '⬇️'}</span>
                                              <span className="text-[10px] font-black uppercase tracking-widest">{qrDownloading ? 'Saving...' : 'Save QR Card'}</span>
                                          </button>
                                      </div>

                                      <div className="bg-emerald-50/80 border border-emerald-100 text-emerald-800 text-xs font-bold p-3.5 rounded-2xl">
                                          Reg No. (<strong className="text-emerald-900">{student.registration_no}</strong>) is securely embedded in this QR.
                                      </div>
                                  </>
                              ) : (
                                  <div className="mt-8 mb-4 p-8 bg-slate-50 border border-slate-200 rounded-3xl text-center shadow-inner">
                                      <div className="w-16 h-16 bg-white shadow-sm rounded-full flex items-center justify-center text-2xl mx-auto mb-4 border border-slate-100">🏢</div>
                                      <h4 className="text-lg font-black text-slate-800 mb-2">Counter Payment Only</h4>
                                      <p className="text-sm font-medium text-slate-500 leading-relaxed">This institution currently accepts fee payments directly at the school office. Please visit the administration desk to clear this fee.</p>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>

                  {!paymentSuccess && !hasRazorpay && hasUPI && (
                      <div className="p-4 sm:p-6 bg-white border-t border-slate-200/50 shrink-0">
                          <button 
                              onClick={handleSubmitPaymentDetails}
                              disabled={paymentProcessing}
                              className="w-full font-black py-4.5 rounded-2xl shadow-[0_8px_20px_rgba(15,23,42,0.15)] transition-all active:scale-95 text-white bg-slate-900 hover:bg-black disabled:opacity-50 text-base tracking-wide"
                          >
                              {paymentProcessing ? 'Logging Payment...' : 'I Have Paid This Amount'}
                          </button>
                      </div>
                  )}

              </div>
          </div>
      , document.body)}

    </div>
  );
}