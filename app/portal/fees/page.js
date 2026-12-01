"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { 
    FaWallet, FaHistory, FaArrowUp, FaArrowDown, 
    FaFileInvoiceDollar, FaChevronRight, FaShieldAlt, 
    FaCheckCircle, FaExclamationTriangle, FaHourglassHalf, 
    FaCheck, FaCopy, FaDownload, FaBuilding, FaCreditCard, 
    FaRupeeSign, FaLock, FaBolt, FaTimes, FaStar, FaInfoCircle
} from 'react-icons/fa';

export default function FeeDetailsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  
  const [student, setStudent] = useState(null);
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [sessionView, setSessionView] = useState(String(new Date().getFullYear())); // Auto-defaults to current year
  
  // Payment Modal State
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [bulkAvailableInvoices, setBulkAvailableInvoices] = useState([]); 
  const [isBulkPayment, setIsBulkPayment] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);

  // BREAKDOWN UI STATE
  const [showBreakdownFor, setShowBreakdownFor] = useState(null);

  // STUDENT WALLET STATES
  const [walletHistory, setWalletHistory] = useState([]);
  const [liveWalletBalance, setLiveWalletBalance] = useState(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [arrearsData, setArrearsData] = useState(null);
  const [showArrearsBreakdownModal, setShowArrearsBreakdownModal] = useState(false);
  const [isArrearsPayment, setIsArrearsPayment] = useState(false);

  // RAZORPAY CONFIG
  const RAZORPAY_API_KEY = "rzp_live_CoJvdRXbYzhkq8"; 

  // ==========================================
  // HARDWARE BACK BUTTON FIX FOR MODALS
  // ==========================================
  useEffect(() => {
      const handleBackButton = () => {
          if (selectedInvoices.length > 0) setSelectedInvoices([]);
          if (showHistoryModal) setShowHistoryModal(false);
      };
      window.addEventListener('popstate', handleBackButton);
      return () => window.removeEventListener('popstate', handleBackButton);
  }, [selectedInvoices, showHistoryModal]);

  const openArrearsPaymentModal = () => {
      if (!arrearsData || !arrearsData.past_arrears || !arrearsData.past_arrears.total_arrears) return;
      const syntheticArrearInv = {
          id: 'arrears-consolidated',
          fee_category: 'Previous Year Due / Arrears (Session 2026)',
          amount: arrearsData.past_arrears.total_arrears,
          original_amount: arrearsData.past_arrears.total_arrears,
          session_name: '2027',
          is_arrears: true
      };
      setIsArrearsPayment(true);
      setSelectedInvoices([syntheticArrearInv]);
      setBulkAvailableInvoices([syntheticArrearInv]);
      setIsBulkPayment(false);
      window.history.pushState({ modal: 'open' }, '', window.location.pathname + '#pay');
  };

  const openPaymentModal = (invoicesToPay, isBulk = false) => {
      const arr = Array.isArray(invoicesToPay) ? invoicesToPay : [invoicesToPay];
      setBulkAvailableInvoices(arr); 
      setSelectedInvoices(arr);      
      setIsBulkPayment(isBulk);
      window.history.pushState({ modal: 'open' }, '', window.location.pathname + '#pay');
  };

  const closePaymentModal = () => {
      setSelectedInvoices([]);
      setBulkAvailableInvoices([]);
      setIsBulkPayment(false);
      if (window.location.hash === '#pay') window.history.back(); 
  };

  const toggleInvoiceSelection = (inv) => {
      if (selectedInvoices.some(i => i.id === inv.id)) {
          setSelectedInvoices(selectedInvoices.filter(i => i.id !== inv.id));
      } else {
          setSelectedInvoices([...selectedInvoices, inv]);
      }
  };

  const openHistoryModal = () => {
      setShowHistoryModal(true);
      window.history.pushState({ modal: 'history' }, '', window.location.pathname + '#history');
  };

  const closeHistoryModal = () => {
      setShowHistoryModal(false);
      if (window.location.hash === '#history') window.history.back();
  };

  const toggleBreakdown = (invoiceId) => {
      setShowBreakdownFor(prev => prev === invoiceId ? null : invoiceId);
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
  }, [selectedInvoices]);

  const fetchData = async (studentData) => {
      try {
          const invRes = await fetch(`https://cfac.in/api/invoices/${studentData.registration_no}`);
          const invData = await invRes.json();
          setInvoices(invData);

          const schRes = await fetch(`https://cfac.in/api/schools/code/${studentData.school_code}`);
          const schData = await schRes.json();
          setSchool(schData);

          const histRes = await fetch(`https://cfac.in/api/wallet-history/${studentData.id}`);
          if (histRes.ok) {
              const histData = await histRes.json();
              const sortedHistory = [...histData].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
              let currentBalance = 0;
              const historyWithBalance = sortedHistory.map(log => {
                  const amt = Math.abs(parseFloat(log.amount)); 
                  const isCredit = log.type?.toLowerCase() === 'credit';
                  currentBalance = isCredit ? currentBalance + amt : currentBalance - amt;
                  return { ...log, runningBalance: currentBalance };
              });
              setWalletHistory(historyWithBalance.reverse());
              setLiveWalletBalance(currentBalance);
          }
      } catch(e) {
          console.error("Failed to fetch fee data.");
      } finally {
          setLoading(false);
      }
  };

  const handleAutomatedPayment = async () => {
      if (selectedInvoices.length === 0) return; 
      setPaymentProcessing(true);
      
      const endpoint = isBulkPayment ? 'https://cfac.in/api/razorpay/create-order-bulk' : 'https://cfac.in/api/razorpay/create-order';
      const bodyObj = isBulkPayment ? { invoice_ids: selectedInvoices.map(i => i.id) } : { invoice_id: selectedInvoices[0].id };

      try {
          const orderRes = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(bodyObj)
          });
          const orderData = await orderRes.json();

          if (!orderRes.ok) throw new Error(orderData.error || "Failed to create order");

          let absoluteLogoUrl = "https://cfac.in/logo2.png"; 
          if (school?.logo_url) {
              absoluteLogoUrl = school.logo_url.startsWith('http') 
                  ? school.logo_url 
                  : `https://cfac.in/api${school.logo_url}`; 
          }

          const options = {
              key: orderData.public_token,			  
              amount: orderData.amount,
              currency: "INR",
              name: school.name,
              description: isBulkPayment ? 'Advance Fee Settlement' : `Payment for ${selectedInvoices[0].fee_category}`,
              image: absoluteLogoUrl, 
              order_id: orderData.order_id,
              webview_intent: true,
              handler: async function (response) {
                  setPaymentProcessing(true);
                  try {
                      const verifyEndpoint = isBulkPayment ? 'https://cfac.in/api/razorpay/verify-payment-bulk' : 'https://cfac.in/api/razorpay/verify-payment';
                      const verifyBodyObj = isBulkPayment 
                          ? { razorpay_payment_id: response.razorpay_payment_id, invoice_ids: selectedInvoices.map(i => i.id) }
                          : { razorpay_payment_id: response.razorpay_payment_id, invoice_id: selectedInvoices[0].id };

                      const verifyRes = await fetch(verifyEndpoint, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(verifyBodyObj)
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
      if (selectedInvoices.length === 0) return; 
      setPaymentProcessing(true);
      
      const cleanCategory = isBulkPayment ? 'AdvanceSettlement' : selectedInvoices[0]?.fee_category.replace(/[^a-zA-Z0-9 ]/g, "").substring(0, 15);
      const magicNote = `${cleanCategory}-${student.registration_no}`;
      
      let verificationClue = "Online Gateway";
      if (school?.payment_mode === 'UPI') verificationClue = `Via Premium QR. Note: ${magicNote}`;

      const manualEndpoint = isBulkPayment ? 'https://cfac.in/api/invoices/bulk-pay' : `https://cfac.in/api/invoices/${selectedInvoices[0].id}/pay`;
      const manualBodyObj = isBulkPayment 
          ? { method: school?.payment_mode || 'UPI', transaction_id: verificationClue, invoice_ids: selectedInvoices.map(i => i.id) }
          : { method: school?.payment_mode || 'UPI', transaction_id: verificationClue };

      try {
          const res = await fetch(manualEndpoint, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(manualBodyObj)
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
          try { document.execCommand('copy'); showCopied(); } catch (err) {}
          document.body.removeChild(textArea);
      }
  };

  const showCopied = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
  };

  const downloadBrandedQR = async (qrUrl, totalAmount, displayCategory) => {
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
          ctx.fillText(`₹${parseFloat(totalAmount).toLocaleString('en-IN')}`, 400, 290);
          
          ctx.fillStyle = '#3b82f6';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(displayCategory.toUpperCase(), 400, 350);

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
      
      const currentTotal = parseFloat(invoice.amount);
      const baseFee = parseFloat(invoice.original_amount || invoice.amount);
      const isLateFeeApplied = invoice.is_late_fee_applied === 1 || invoice.is_late_fee_applied === true;
      
      let penaltyAmount = 0;
      if (isLateFeeApplied) {
          const unit = parseFloat(invoice.late_fee_amount) || 0;
          const cycles = parseInt(invoice.penalty_count) || 1;
          penaltyAmount = unit > 0 ? (unit * cycles) : Math.max(0, currentTotal - baseFee);
      }
      
      const baseAfterConcession = currentTotal - penaltyAmount;
      const discountAmount = Math.max(0, baseFee - baseAfterConcession);
      
      const hasDiscount = discountAmount > 0;
      const hasPenalty = penaltyAmount > 0;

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
                                  ${hasDiscount ? `<span style="text-decoration: line-through; color: #94a3b8; font-size: 11px; display: block;">₹${baseFee.toLocaleString('en-IN')}</span><span style="font-size: 10px; color: #10b981; display: block; margin-bottom: 2px;">- ₹${discountAmount.toLocaleString('en-IN')} (Discount)</span>` : `<span style="font-size: 11px; color: #64748b; display: block; margin-bottom: 2px;">Base: ₹${baseFee.toLocaleString('en-IN')}</span>`}
                                  ${hasPenalty ? `<span style="font-size: 10px; color: #ef4444; display: block; margin-bottom: 2px;">+ ₹${penaltyAmount.toLocaleString('en-IN')} (Late Fine)</span>` : ''}
                                  <span style="font-size: 14px;">₹${currentTotal.toLocaleString('en-IN')}</span>
                                  ${hasDiscount && invoice.concession_remarks ? `<span style="display: block; font-size: 10px; color: #d97706; margin-top: 4px; background: #fffbeb; padding: 2px 4px; border-radius: 4px;">${invoice.concession_remarks}</span>` : ''}
                              </td>
                          </tr>
                          <tr class="total-row"><td colspan="2" class="right" style="color: #64748b;">Total Amount Received</td><td class="right total-amount">₹${currentTotal.toLocaleString('en-IN')}</td></tr>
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

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-black animate-pulse uppercase tracking-widest text-sm">{t('syncing_ledger')}</div>;
  if (!student) return <div className="p-8 text-center text-red-500 font-bold">{t('please_log_in_to_view_fees')}</div>;

  const now = new Date();
  const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  // SEPARATE INVOICES BY ACADEMIC SESSION
  const advanceInvoices = invoices.filter(inv => inv.session_name === '2027' || inv.is_advance === 1);
  const currentSessionInvoices = invoices.filter(inv => (inv.session_name === '2026' || !inv.session_name) && inv.is_advance !== 1);

  const activeViewInvoices = sessionView === '2027' ? advanceInvoices : currentSessionInvoices;

  // ALL DUES FOR ACTIVE SESSION TAB
  const allPendingInvoices = activeViewInvoices.filter(inv => inv.status === 'Pending');
  
  // CURRENT MONTH DUES
  const pendingInvoices = sessionView === '2027'
      ? allPendingInvoices 
      : allPendingInvoices.filter(inv => {
          if (!inv.due_date) return true; 
          const dueDate = new Date(inv.due_date);
          return dueDate <= endOfCurrentMonth;
      });

  const futureInvoices = sessionView === '2027'
      ? []
      : allPendingInvoices.filter(inv => inv.due_date && new Date(inv.due_date) > endOfCurrentMonth);
  const hasFutureDues = futureInvoices.length > 0;
  
  const processingInvoices = activeViewInvoices.filter(i => i.status === 'Processing');
  const paidInvoices = activeViewInvoices.filter(i => i.status === 'Paid');

  const pendingAdvanceCount = advanceInvoices.filter(i => i.status === 'Pending').length;
  const currentOutstandingTotal = pendingInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);

  let liveFeatures = {};
  if (school && school.features_config) {
      try { liveFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : school.features_config; } catch(e) {}
  }

  // DYNAMIC MODAL VARIABLES
  const totalAmountToPay = selectedInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
  const totalOriginalToPay = selectedInvoices.reduce((sum, inv) => sum + parseFloat(inv.original_amount || inv.amount), 0);
  const displayCategory = isBulkPayment ? 'Advance Fee Settlement' : selectedInvoices[0]?.fee_category;

  const cleanCategoryForUrl = isBulkPayment ? 'AdvancePayment' : selectedInvoices[0]?.fee_category.replace(/[^a-zA-Z0-9 ]/g, "").substring(0, 15);
  const magicNote = `${cleanCategoryForUrl}-${student.registration_no}`;
  const baseUpiParams = `pa=${school?.upi_id}&pn=${encodeURIComponent(school?.name || 'CFAC School')}&mc=8220&am=${totalAmountToPay}&cu=INR&tn=${encodeURIComponent(magicNote)}`;
  const upiLink = `upi://pay?${baseUpiParams}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(upiLink)}&color=0f172a&margin=5`;

  const hasRazorpay = !!school?.razorpay_key;
  const hasUPI = !!school?.upi_id;
  
  const isUpcomingSessionTab = parseInt(sessionView, 10) > now.getFullYear();

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in font-sans select-none pb-6">
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUpModal {
            0% { transform: translateY(100%) scale(0.95); opacity: 0; }
            100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes shimmer {
            0% { background-position: -1000px 0; }
            100% { background-position: 1000px 0; }
        }
        @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-4px); }
            100% { transform: translateY(0px); }
        }
        .animate-modal-slide { 
            animation: slideUpModal 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards; 
        }
        .animate-float {
            animation: float 3s ease-in-out infinite;
        }
        .glass-panel {
            background: rgba(255, 255, 255, 0.96);
            backdrop-filter: blur(16px);
            -webkit-backdrop-filter: blur(16px);
        }
        .shimmer-effect {
            background: linear-gradient(to right, #f1f5f9 4%, #e2e8f0 25%, #f1f5f9 36%);
            background-size: 1000px 0;
            animation: shimmer 2s infinite linear;
        }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}} />

      {/* 1. COMPACT APP HEADER CARD */}
      <div className="bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-lg text-white relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
              <div>
                  <h2 className="text-xl sm:text-3xl font-black tracking-tight leading-tight">{t('fee_management_title')}</h2>
                  <p className="text-blue-200/90 mt-1 text-xs sm:text-sm font-medium">{t('track_and_pay_fees_desc')}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/15 px-4 py-3.5 sm:px-6 sm:py-4 rounded-2xl flex md:flex-col items-center justify-between md:justify-center md:text-center md:min-w-[200px]">
                  <p className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">
                      {sessionView === '2027' ? '2027 Advance Dues' : t('current_outstanding_label')}
                  </p>
                  <p className="text-2xl sm:text-3xl font-black text-white tabular-nums tracking-tight md:mt-0.5">
                      <FaRupeeSign className="inline-block text-base sm:text-xl mb-1 opacity-75" />
                      {currentOutstandingTotal.toLocaleString('en-IN')}
                  </p>
              </div>
          </div>
      </div>

      {/* 2. NATIVE APP SEGMENTED SESSION SWITCHER */}
      {advanceInvoices && advanceInvoices.length > 0 && (
          <div className="space-y-2.5 animate-fade-in">
              {/* Segmented Pill Control */}
              <div className="bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 grid grid-cols-2 gap-1 shadow-inner">
                  <button
                      type="button"
                      onClick={() => setSessionView('2026')}
                      className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-[0.98] ${
                          sessionView === '2026'
                              ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200/80'
                              : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                      <span className={`w-2 h-2 rounded-full shrink-0 ${sessionView === '2026' ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      <span>Session 2026</span>
                  </button>

                  <button
                      type="button"
                      onClick={() => setSessionView('2027')}
                      className={`py-2.5 px-3 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 flex items-center justify-center gap-1.5 whitespace-nowrap active:scale-[0.98] ${
                          sessionView === '2027'
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                              : 'text-indigo-700 hover:bg-white/60'
                      }`}
                  >
                      <FaStar className={`text-[11px] shrink-0 ${sessionView === '2027' ? 'text-amber-300' : 'text-amber-500'}`} />
                      <span>Session 2027</span>
                      {pendingAdvanceCount > 0 && (
                          <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none tabular-nums ${
                              sessionView === '2027'
                                  ? 'bg-amber-400 text-slate-900'
                                  : 'bg-indigo-100 text-indigo-700'
                          }`}>
                              {pendingAdvanceCount}
                          </span>
                      )}
                  </button>
              </div>

              {/* Sleek Native Prompt Strip when viewing 2026 */}
              {sessionView === '2026' && pendingAdvanceCount > 0 && (
                  <button
                      type="button"
                      onClick={() => setSessionView('2027')}
                      className="w-full bg-indigo-50/90 hover:bg-indigo-100/80 active:scale-[0.99] border border-indigo-200/70 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 transition-all text-left"
                  >
                      <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                              <FaBolt className="text-[10px]" />
                          </span>
                          <p className="text-xs font-bold text-indigo-900 truncate">
                              Session 2027 advance fees are open ({pendingAdvanceCount} due)
                          </p>
                      </div>
                      <FaChevronRight className="text-indigo-500 text-xs shrink-0" />
                  </button>
              )}
          </div>
      )}

      {/* PREVIOUS YEAR ARREARS CARD (SESSION 2026 DUES CARRIED FORWARD) */}
      {sessionView === '2027' && arrearsData && arrearsData.past_arrears && arrearsData.past_arrears.total_arrears > 0 && (
          <div className="bg-gradient-to-br from-amber-500 via-orange-500 to-red-600 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-lg relative overflow-hidden animate-fade-in border border-amber-300/40">
              <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-black uppercase tracking-wider">
                              <FaHistory className="text-amber-200 text-[10px]" /> Previous Year Due
                          </span>
                          {arrearsData.is_past_session_locked ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/25 text-[10px] font-bold text-amber-100">
                                  <FaLock className="text-[9px]" /> Session 2026 Finalized
                              </span>
                          ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/20 text-[10px] font-bold text-amber-100">
                                  Session 2026 Outstanding
                              </span>
                          )}
                      </div>
                      <h3 className="text-lg sm:text-2xl font-black tracking-tight leading-snug">
                          Carried-Forward Balance: ₹{Number(arrearsData.past_arrears.total_arrears).toLocaleString('en-IN')}
                      </h3>
                      <p className="text-amber-100 text-xs sm:text-sm max-w-xl leading-relaxed">
                          Unpaid fees from Session 2026 have been safely carried forward. Any payment made will be officially credited and receipted under Session 2027 accounts.
                      </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
                      <button
                          type="button"
                          onClick={() => setShowArrearsBreakdownModal(true)}
                          className="bg-white/20 hover:bg-white/30 text-white font-bold px-4 py-2.5 rounded-xl border border-white/30 text-xs sm:text-sm transition-all text-center flex items-center justify-center gap-2"
                      >
                          <FaInfoCircle className="text-xs" />
                          <span>View Breakdown ({arrearsData.past_arrears.invoices.length})</span>
                      </button>
                      {liveFeatures?.student_portal_fees?.allow_online_payments && (
                          <button
                              type="button"
                              onClick={openArrearsPaymentModal}
                              className="bg-white text-orange-950 hover:bg-amber-50 font-black px-5 py-2.5 rounded-xl shadow-md text-xs sm:text-sm transition-transform active:scale-95 text-center flex items-center justify-center gap-2 whitespace-nowrap"
                          >
                              <FaBolt className="text-amber-500 text-sm" />
                              <span>Pay Arrears Online</span>
                          </button>
                      )}
                  </div>
              </div>
          </div>
      )}

      {/* 3. COMPACT 2027 ADVANCE HERO CARD (WHEN 2027 TAB IS SELECTED) */}
      {sessionView === '2027' && (
          <div className="bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 rounded-2xl sm:rounded-3xl p-4 sm:p-6 text-white shadow-md relative overflow-hidden animate-fade-in">
              <div className="absolute -top-10 -right-10 w-44 h-44 bg-white/10 rounded-full blur-2xl pointer-events-none" />
              <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="space-y-1.5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-extrabold uppercase tracking-wider">
                          <FaStar className="text-amber-300 text-[10px]" /> 2027 Advance Desk
                      </span>
                      <h3 className="text-lg sm:text-2xl font-black tracking-tight leading-snug">
                          Pay Session 2027 Tuition in Advance
                      </h3>
                      <p className="text-blue-100/95 text-xs sm:text-sm max-w-xl leading-relaxed">
                          Clear upcoming 2027 admission and monthly fees early for an uninterrupted record and next-grade access.
                      </p>
                  </div>
                  {allPendingInvoices.length > 0 && liveFeatures?.student_portal_fees?.allow_online_payments && (
                      <button
                          type="button"
                          onClick={() => openPaymentModal(allPendingInvoices, true)}
                          className="w-full md:w-auto bg-white text-indigo-900 hover:bg-slate-50 font-extrabold px-5 py-3 rounded-xl shadow-md transition-transform active:scale-[0.98] text-xs sm:text-sm shrink-0 flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                          <FaBolt className="text-amber-500 text-sm shrink-0" />
                          <span>Pay All 2027 Fees ({allPendingInvoices.length})</span>
                      </button>
                  )}
              </div>
          </div>
      )}

      {/* 4. STUDENT WALLET WIDGET */}
      <div className="bg-gradient-to-r from-teal-50 to-emerald-50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs border border-teal-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 relative overflow-hidden">
          <FaWallet className="absolute -right-8 -top-8 text-8xl text-teal-500 opacity-5 pointer-events-none" />
          
          <div className="flex items-center gap-3.5 sm:gap-5 relative z-10 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center text-xl sm:text-2xl shrink-0 border border-teal-100 text-teal-600">
                  <FaWallet />
              </div>
              <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-extrabold text-teal-950 tracking-tight">{t('student_wallet_title')}</h3>
                  {liveWalletBalance === 0 ? (
                      <p className="text-teal-700 font-semibold text-xs sm:text-sm mt-0.5">{t('wallet_cleared')}</p>
                  ) : liveWalletBalance > 0 ? (
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <p className="text-emerald-600 font-black text-xl sm:text-2xl tracking-tight tabular-nums">
                              + ₹{liveWalletBalance.toLocaleString('en-IN')}
                          </p>
                          <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md uppercase tracking-wider border border-emerald-200">
                              {t('saved_badge')}
                          </span>
                      </div>
                  ) : (
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                          <p className="text-red-500 font-black text-xl sm:text-2xl tracking-tight tabular-nums">
                              - ₹{Math.abs(liveWalletBalance).toLocaleString('en-IN')}
                          </p>
                          <span className="text-[10px] font-extrabold text-red-700 bg-red-100 px-2 py-0.5 rounded-md uppercase tracking-wider border border-red-200">
                              {t('shortfall_badge')}
                          </span>
                      </div>
                  )}
              </div>
          </div>

          <button
              type="button"
              onClick={openHistoryModal}
              className="relative z-10 w-full sm:w-auto bg-white hover:bg-teal-50/50 text-teal-700 border border-teal-200 font-bold text-xs sm:text-sm px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl shadow-2xs transition-all active:scale-[0.98] flex items-center justify-center gap-2 shrink-0"
          >
              <FaHistory className="text-sm" /> {t('wallet_history_btn')}
          </button>
      </div>

      {/* 5. "PAY IN ADVANCE" CARD (FOR FUTURE MONTHS IN 2026) */}
      {hasFutureDues && allPendingInvoices.length > 1 && liveFeatures?.student_portal_fees?.allow_online_payments && (
          <div 
              onClick={() => openPaymentModal(allPendingInvoices, true)}
              className="group relative bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-xs hover:shadow-md transition-all duration-300 cursor-pointer overflow-hidden border border-slate-200 active:scale-[0.99]"
          >
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                          <FaFileInvoiceDollar className="text-lg sm:text-xl" />
                      </div>
                      <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-0.5">
                              <h4 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">{t('pay_in_advance_title', 'Pay in Advance')}</h4>
                              <span className="bg-indigo-50 text-indigo-700 text-[9px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider inline-flex items-center gap-1 border border-indigo-100">
                                  <FaStar className="text-amber-400 text-[10px]" /> {t('flexible_badge', 'Flexible')}
                              </span>
                          </div>
                          <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                              {t('pay_in_advance_desc', 'Select upcoming months and pay your dues in advance to avoid monthly reminders.')}
                          </p>
                      </div>
                  </div>

                  <div className="w-full md:w-auto shrink-0">
                      <div className="flex items-center justify-center gap-2 bg-slate-900 text-white font-bold text-xs sm:text-sm px-5 py-3 rounded-xl shadow-xs group-hover:bg-indigo-600 transition-colors w-full md:w-max">
                          <span>{t('select_months_btn', 'Select Months')}</span>
                          <FaChevronRight className="text-[11px] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* 6. PENDING DUES (NATIVE APP PAYMENT CARDS) */}
      <div className="pt-1">
          <h3 className="text-xs sm:text-sm font-black text-slate-700 uppercase tracking-widest mb-3.5 flex items-center gap-2.5 px-0.5">
              {isUpcomingSessionTab ? (
                  <>
                      <span className="bg-indigo-100 text-indigo-600 p-1.5 rounded-lg text-sm">
                          <FaStar />
                      </span>
                      <span>Session {sessionView} Advance Fees</span>
                  </>
              ) : (
                  <>
                      <span className="bg-red-100 text-red-600 p-1.5 rounded-lg text-sm">
                          <FaExclamationTriangle />
                      </span>
                      <span>{t('action_required_title')}</span>
                  </>
              )}
          </h3>
          
          {pendingInvoices.length === 0 && processingInvoices.length === 0 ? (
              <div className="bg-emerald-50 border border-emerald-200 p-7 rounded-2xl sm:rounded-3xl text-center shadow-2xs">
                  <FaCheckCircle className="text-4xl text-emerald-500 mb-2.5 mx-auto" />
                  <h4 className="text-lg font-bold text-emerald-800">{t('caught_up_title')}</h4>
                  <p className="text-emerald-600 mt-1 text-xs sm:text-sm font-medium">{t('no_pending_fees_msg')}</p>
              </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingInvoices.map(invoice => {
                      const currentTotal = parseFloat(invoice.amount);
                      const baseFee = parseFloat(invoice.original_amount || invoice.amount);
                      const isLateFeeApplied = invoice.is_late_fee_applied === 1 || invoice.is_late_fee_applied === true;
                      
                      let penaltyAmount = 0;
                      if (isLateFeeApplied) {
                          const unit = parseFloat(invoice.late_fee_amount) || 0;
                          const cycles = parseInt(invoice.penalty_count) || 1;
                          penaltyAmount = unit > 0 ? (unit * cycles) : Math.max(0, currentTotal - baseFee);
                      }
                      
                      const baseAfterConcession = currentTotal - penaltyAmount;
                      const discountAmount = Math.max(0, baseFee - baseAfterConcession);

                      const cleanRemark = invoice.concession_remarks
                          ? invoice.concession_remarks
                                .replace(/â‚¹/g, '₹')
                                .split('|')
                                .map(s => s.trim())
                                .filter(s => s && !s.toLowerCase().startsWith('penalty applied'))
                                .join(' • ')
                          : '';

                      const hasAdjustments = discountAmount > 0 || penaltyAmount > 0 || Boolean(cleanRemark);
                      
                      let warningMsg = null;
                      if (!isLateFeeApplied && invoice.late_fee_amount > 0 && invoice.due_date) {
                          const d = new Date(invoice.due_date);
                          d.setDate(d.getDate() + parseInt(invoice.grace_days || 0));
                          const formattedDate = d.toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
                          const typeText = invoice.late_fee_type === 'Daily' ? 'daily ' : (invoice.late_fee_type === 'Recurring' ? 'recurring ' : '');
                          warningMsg = `Pay by ${formattedDate} to avoid a ₹${invoice.late_fee_amount} ${typeText}late fee.`;
                      }

                      const isShowingBreakdown = showBreakdownFor === invoice.id;
                      const dueDateFormatted = invoice.due_date
                          ? new Date(invoice.due_date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                          : t('immediate_due');

                      const isFutureAdvance =
                          (invoice.due_date && new Date(invoice.due_date) > endOfCurrentMonth) ||
                          (parseInt(invoice.session_name, 10) > now.getFullYear());

                      return (
                      <div
                          key={invoice.id}
                          className={`bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs border relative overflow-hidden flex flex-col justify-between ${
                              isFutureAdvance ? 'border-indigo-100' : 'border-red-100/90'
                          }`}
                      >
                          <div
                              className={`absolute top-0 left-0 w-1.5 h-full ${
                                  isFutureAdvance ? 'bg-indigo-500' : 'bg-red-500'
                              }`}
                          />
                          
                          <div className="pl-1.5">
                              {/* ROW 1: Dynamic Status Badge + Due Date */}
                              <div className="flex items-center justify-between gap-2 mb-2.5">
                                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                      {isFutureAdvance ? (
                                          <span className="bg-indigo-50 text-indigo-700 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider border border-indigo-200/70">
                                              {invoice.session_name ? `${invoice.session_name} Advance Open` : 'Advance Open'}
                                          </span>
                                      ) : (
                                          <span className="bg-red-50 text-red-600 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider border border-red-100">
                                              {t('due_now_badge')}
                                          </span>
                                      )}

                                      {invoice.is_arrears === 1 && (
                                          <span className="bg-amber-50 text-amber-800 text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider border border-amber-200">
                                              Past Arrears
                                          </span>
                                      )}
                                  </div>
                                  <span className="text-[11px] font-bold text-slate-400 whitespace-nowrap shrink-0">
                                      {t('due_label')}: <span className="text-slate-600">{dueDateFormatted}</span>
                                  </span>
                              </div>

                              {/* ROW 2: Title + Total Amount (Never Cramped) */}
                              <div className="flex items-baseline justify-between gap-3 mb-3">
                                  <h4 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug min-w-0">
                                      {invoice.fee_category}
                                  </h4>
                                  <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums shrink-0 leading-none">
                                      ₹{currentTotal.toLocaleString('en-IN')}
                                  </p>
                              </div>

                              {/* ROW 3: Clean Price Adjustment / Late Fine Strip */}
                              {hasAdjustments && (
                                  <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl px-3 py-2.5 mb-3.5 space-y-1.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                              {discountAmount > 0 ? (
                                                  <>
                                                      <span className="font-semibold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                                      <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/70">
                                                          - ₹{discountAmount.toLocaleString('en-IN')} Discount
                                                      </span>
                                                  </>
                                              ) : (
                                                  <span className="font-semibold text-slate-500">
                                                      Base: <strong className="text-slate-700">₹{baseFee.toLocaleString('en-IN')}</strong>
                                                  </span>
                                              )}

                                              {penaltyAmount > 0 && (
                                                  <span className="font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200/70">
                                                      + ₹{penaltyAmount.toLocaleString('en-IN')} Late Fine
                                                  </span>
                                              )}
                                          </div>

                                          {penaltyAmount > 0 && (
                                              <button
                                                  type="button"
                                                  onClick={() => toggleBreakdown(invoice.id)}
                                                  className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 inline-flex items-center gap-1 shrink-0 active:scale-95"
                                              >
                                                  <FaInfoCircle className="text-xs" />
                                                  <span>{isShowingBreakdown ? 'Hide' : 'Breakdown'}</span>
                                              </button>
                                          )}
                                      </div>

                                      {cleanRemark && !isShowingBreakdown && (
                                          <p className="text-[11px] font-semibold text-amber-700 bg-amber-50/80 border border-amber-200/60 rounded-lg px-2.5 py-1 leading-snug">
                                              {cleanRemark}
                                          </p>
                                      )}
                                  </div>
                              )}

                              {/* Grace Period Warning */}
                              {warningMsg && (
                                  <p className="text-[11px] font-semibold text-amber-700 mb-3.5 bg-amber-50 px-3 py-2 rounded-xl border border-amber-200/70 flex items-start gap-1.5 leading-snug">
                                      <FaInfoCircle className="shrink-0 mt-0.5 text-amber-500" />
                                      <span>{warningMsg}</span>
                                  </p>
                              )}

                              {/* Expandable Fee Breakdown */}
                              {isShowingBreakdown && (
                                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 mb-3.5 text-xs animate-fade-in">
                                      <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-2.5">
                                          <h5 className="font-extrabold text-slate-700 uppercase tracking-wider text-[11px]">Fee Calculation Breakdown</h5>
                                          <button type="button" onClick={() => toggleBreakdown(invoice.id)} className="text-slate-400 hover:text-red-500 p-0.5">
                                              <FaTimes />
                                          </button>
                                      </div>
                                      <div className="space-y-1.5 font-medium text-slate-600 mb-2.5 tabular-nums">
                                          <div className="flex justify-between items-center gap-2">
                                              <span>Base Tuition Fee</span>
                                              <span className="font-bold text-slate-800">₹{baseFee.toLocaleString('en-IN')}</span>
                                          </div>
                                          {discountAmount > 0 && (
                                              <div className="flex justify-between items-center gap-2 text-emerald-600">
                                                  <span>Approved Concession</span>
                                                  <span className="font-bold">- ₹{discountAmount.toLocaleString('en-IN')}</span>
                                              </div>
                                          )}
                                          {penaltyAmount > 0 && (
                                              <div className="flex justify-between items-start gap-2 text-red-600">
                                                  <span className="leading-snug">
                                                      Late Fine ({invoice.late_fee_type || 'Flat'} @ ₹{invoice.late_fee_amount} &times; {invoice.penalty_count || 1} {invoice.late_fee_type === 'Recurring' ? 'cycle(s)' : invoice.late_fee_type === 'Daily' ? 'day(s)' : ''})
                                                  </span>
                                                  <span className="font-bold shrink-0">+ ₹{penaltyAmount.toLocaleString('en-IN')}</span>
                                              </div>
                                          )}
                                      </div>
                                      <div className="flex justify-between items-center pt-2.5 border-t border-slate-200 font-extrabold text-slate-900 text-xs sm:text-sm tabular-nums">
                                          <span>Total Payable</span>
                                          <span className="text-blue-600 text-base">₹{currentTotal.toLocaleString('en-IN')}</span>
                                      </div>
                                      {cleanRemark && (
                                          <div className="mt-2.5 pt-2.5 border-t border-slate-200/70">
                                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Official Remark</span>
                                              <p className="text-[11px] text-slate-600 font-medium leading-snug">{cleanRemark}</p>
                                          </div>
                                      )}
                                  </div>
                              )}
                          </div>
                          
                          <div className="pl-1.5 pt-1">
                              {liveFeatures?.student_portal_fees?.allow_online_payments ? (
                                  <button 
                                      type="button"
                                      onClick={() => openPaymentModal(invoice, false)}
                                      className={`w-full text-white font-extrabold py-3.5 rounded-xl shadow-sm transition-all active:scale-[0.98] text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 ${
                                          isFutureAdvance
                                              ? 'bg-indigo-600 hover:bg-indigo-700'
                                              : 'bg-slate-900 hover:bg-black'
                                      }`}
                                  >
                                      {isFutureAdvance ? (
                                          <>
                                              <FaBolt className="text-amber-300 text-sm" />
                                              <span>Pay in Advance</span>
                                          </>
                                      ) : (
                                          <>
                                              <FaShieldAlt className="text-sm" />
                                              <span>{t('pay_now_securely_btn')}</span>
                                          </>
                                      )}
                                  </button>
                              ) : (
                                  <div className="w-full bg-slate-50 text-slate-500 text-center py-3 rounded-xl border border-slate-200">
                                      <p className="text-xs font-extrabold text-slate-700">{t('online_payments_paused')}</p>
                                      <p className="text-[10px] font-bold uppercase tracking-wider mt-0.5">{t('pay_at_counter_msg')}</p>
                                  </div>
                              )}
                          </div>
                      </div>
                  )})}

                  {/* PROCESSING INVOICES (MATCHING CLEAN LAYOUT) */}
                  {processingInvoices.map(invoice => {
                      const currentTotal = parseFloat(invoice.amount);
                      const baseFee = parseFloat(invoice.original_amount || invoice.amount);
                      const isLateFeeApplied = invoice.is_late_fee_applied === 1 || invoice.is_late_fee_applied === true;
                      
                      let penaltyAmount = 0;
                      if (isLateFeeApplied) {
                          const unit = parseFloat(invoice.late_fee_amount) || 0;
                          const cycles = parseInt(invoice.penalty_count) || 1;
                          penaltyAmount = unit > 0 ? (unit * cycles) : Math.max(0, currentTotal - baseFee);
                      }
                      
                      const baseAfterConcession = currentTotal - penaltyAmount;
                      const discountAmount = Math.max(0, baseFee - baseAfterConcession);
                      const hasAdjustments = discountAmount > 0 || penaltyAmount > 0 || Boolean(invoice.concession_remarks);
                      const isShowingBreakdown = showBreakdownFor === invoice.id;

                      return (
                      <div key={invoice.id} className="bg-amber-50/80 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs border border-amber-200 relative overflow-hidden flex flex-col justify-between">
                          <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />
                          
                          <div className="pl-1.5">
                              <div className="flex items-center justify-between gap-2 mb-2.5">
                                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider inline-flex items-center gap-1.5 border border-amber-200">
                                      <FaHourglassHalf /> {t('verification_in_progress_badge')}
                                  </span>
                              </div>

                              <div className="flex items-baseline justify-between gap-3 mb-2">
                                  <div className="min-w-0">
                                      <h4 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">{invoice.fee_category}</h4>
                                      <p className="text-[11px] font-semibold text-amber-700 mt-0.5">{t('status_awaiting_approval')}</p>
                                  </div>
                                  <p className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums shrink-0 leading-none">
                                      ₹{currentTotal.toLocaleString('en-IN')}
                                  </p>
                              </div>

                              {hasAdjustments && (
                                  <div className="bg-white/80 border border-amber-200/80 rounded-xl px-3 py-2.5 mb-3.5 space-y-1.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                              {discountAmount > 0 ? (
                                                  <>
                                                      <span className="font-semibold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                                      <span className="font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/70">
                                                          - ₹{discountAmount.toLocaleString('en-IN')} Discount
                                                      </span>
                                                  </>
                                              ) : (
                                                  <span className="font-semibold text-slate-500">
                                                      Base: <strong className="text-slate-700">₹{baseFee.toLocaleString('en-IN')}</strong>
                                                  </span>
                                              )}
                                              {penaltyAmount > 0 && (
                                                  <span className="font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-200/70">
                                                      + ₹{penaltyAmount.toLocaleString('en-IN')} Late Fine
                                                  </span>
                                              )}
                                          </div>
                                          {penaltyAmount > 0 && (
                                              <button
                                                  type="button"
                                                  onClick={() => toggleBreakdown(invoice.id)}
                                                  className="text-[11px] font-bold text-amber-800 inline-flex items-center gap-1 shrink-0"
                                              >
                                                  <FaInfoCircle className="text-xs" />
                                                  <span>{isShowingBreakdown ? 'Hide' : 'Breakdown'}</span>
                                              </button>
                                          )}
                                      </div>

                                      {invoice.concession_remarks && !isShowingBreakdown && (
                                          <p className="text-[11px] font-semibold text-amber-800 leading-snug">
                                              {invoice.concession_remarks}
                                          </p>
                                      )}
                                  </div>
                              )}

                              {isShowingBreakdown && (
                                  <div className="bg-white border border-amber-200 rounded-xl p-3.5 mb-3.5 text-xs animate-fade-in">
                                      <div className="flex justify-between items-center border-b border-amber-200 pb-2 mb-2.5">
                                          <h5 className="font-extrabold text-amber-800 uppercase tracking-wider text-[11px]">Fee Calculation Breakdown</h5>
                                          <button type="button" onClick={() => toggleBreakdown(invoice.id)} className="text-slate-400 hover:text-red-500">
                                              <FaTimes />
                                          </button>
                                      </div>
                                      <div className="space-y-1.5 font-medium text-amber-900 mb-2.5 tabular-nums">
                                          <div className="flex justify-between items-center gap-2">
                                              <span>Base Tuition Fee</span>
                                              <span className="font-bold">₹{baseFee.toLocaleString('en-IN')}</span>
                                          </div>
                                          {discountAmount > 0 && (
                                              <div className="flex justify-between items-center gap-2 text-emerald-600">
                                                  <span>Approved Concession</span>
                                                  <span className="font-bold">- ₹{discountAmount.toLocaleString('en-IN')}</span>
                                              </div>
                                          )}
                                          {penaltyAmount > 0 && (
                                              <div className="flex justify-between items-start gap-2 text-red-600">
                                                  <span className="leading-snug">
                                                      Late Fine ({invoice.late_fee_type || 'Flat'} @ ₹{invoice.late_fee_amount} &times; {invoice.penalty_count || 1} {invoice.late_fee_type === 'Recurring' ? 'cycle(s)' : invoice.late_fee_type === 'Daily' ? 'day(s)' : ''})
                                                  </span>
                                                  <span className="font-bold shrink-0">+ ₹{penaltyAmount.toLocaleString('en-IN')}</span>
                                              </div>
                                          )}
                                      </div>
                                      <div className="flex justify-between items-center pt-2.5 border-t border-amber-200 font-extrabold text-amber-900 text-xs sm:text-sm tabular-nums">
                                          <span>Total Payable</span>
                                          <span className="text-amber-700 text-base">₹{currentTotal.toLocaleString('en-IN')}</span>
                                      </div>
                                  </div>
                              )}
                          </div>

                          <div className="pl-1.5 pt-1">
                              <button disabled className="w-full bg-amber-200/90 text-amber-900 font-extrabold py-3.5 rounded-xl cursor-not-allowed text-xs sm:text-sm">
                                  {t('payment_under_review_btn')}
                              </button>
                          </div>
                      </div>
                  )})}
              </div>
          )}
      </div>

      {/* 7. PAST PAYMENTS */}
      <div className="pt-2">
          <h3 className="text-xs sm:text-sm font-black text-slate-700 uppercase tracking-widest mb-3.5 flex items-center gap-2.5 px-0.5">
              <span className="bg-emerald-100 text-emerald-600 p-1.5 rounded-lg text-sm"><FaFileInvoiceDollar /></span>
              <span>{t('payment_history_title')}</span>
          </h3>
          
          <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xs border border-slate-200 overflow-hidden">
              {paidInvoices.length === 0 ? (
                  <div className="p-10 text-center text-slate-400 font-bold text-xs sm:text-sm">{t('no_past_payments_found')}</div>
              ) : (
                  <>
                      {/* DESKTOP TABLE VIEW */}
                      <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse whitespace-nowrap">
                              <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200">
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">{t('description_header')}</th>
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">{t('amount_header')}</th>
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">{t('date_paid_header')}</th>
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">{t('status_header')}</th>
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider text-right">{t('receipt_header')}</th>
                                  </tr>
                              </thead>
                              <tbody>
                                  {paidInvoices.map(invoice => {
                                      const currentTotal = parseFloat(invoice.amount);
                                      const baseFee = parseFloat(invoice.original_amount || invoice.amount);
                                      const isLateFeeApplied = invoice.is_late_fee_applied === 1 || invoice.is_late_fee_applied === true;
                                      
                                      let penaltyAmount = 0;
                                      if (isLateFeeApplied) {
                                          const unit = parseFloat(invoice.late_fee_amount) || 0;
                                          const cycles = parseInt(invoice.penalty_count) || 1;
                                          penaltyAmount = unit > 0 ? (unit * cycles) : Math.max(0, currentTotal - baseFee);
                                      }
                                      
                                      const baseAfterConcession = currentTotal - penaltyAmount;
                                      const discountAmount = Math.max(0, baseFee - baseAfterConcession);

                                      return (
                                      <tr key={invoice.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                                          <td className="p-4 font-bold text-slate-800">{invoice.fee_category}</td>
                                          <td className="p-4 tabular-nums">
                                              {discountAmount > 0 || penaltyAmount > 0 ? (
                                                  <div className="flex flex-col">
                                                      {discountAmount > 0 ? (
                                                          <span className="text-[11px] font-bold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                                      ) : (
                                                          <span className="text-[10px] font-bold text-slate-400">Base: ₹{baseFee.toLocaleString('en-IN')}</span>
                                                      )}
                                                      {penaltyAmount > 0 && (
                                                          <span className="text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded w-max mt-0.5">
                                                              + ₹{penaltyAmount.toLocaleString('en-IN')} Fine
                                                          </span>
                                                      )}
                                                      <span className="font-black text-emerald-600 text-lg mt-0.5">₹{currentTotal.toLocaleString('en-IN')}</span>
                                                      {invoice.concession_remarks && <span className="block text-[10px] font-bold text-amber-700 mt-1 bg-amber-50 px-1.5 py-0.5 rounded w-max border border-amber-100 max-w-[180px] truncate" title={invoice.concession_remarks}>{invoice.concession_remarks}</span>}
                                                  </div>
                                              ) : (
                                                  <span className="font-black text-emerald-600 text-lg">₹{currentTotal.toLocaleString('en-IN')}</span>
                                              )}
                                          </td>
                                          <td className="p-4 text-sm font-bold text-slate-500">{new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</td>
                                          <td className="p-4">
                                              <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black px-2.5 py-1 rounded-lg inline-flex items-center gap-1 uppercase tracking-wider">
                                                  <FaCheck /> {t('verified_status')}
                                              </span>
                                          </td>
                                          <td className="p-4 text-right">
                                              <button type="button" onClick={() => downloadReceipt(invoice)} className="bg-white border border-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-xl hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-all shadow-2xs">
                                                  {t('print_pdf_btn')}
                                              </button>
                                          </td>
                                      </tr>
                                  )})}
                              </tbody>
                          </table>
                      </div>

                      {/* MOBILE CARD VIEW */}
                      <div className="md:hidden flex flex-col divide-y divide-slate-100">
                          {paidInvoices.map(invoice => {
                              const currentTotal = parseFloat(invoice.amount);
                              const baseFee = parseFloat(invoice.original_amount || invoice.amount);
                              const isLateFeeApplied = invoice.is_late_fee_applied === 1 || invoice.is_late_fee_applied === true;
                              
                              let penaltyAmount = 0;
                              if (isLateFeeApplied) {
                                  const unit = parseFloat(invoice.late_fee_amount) || 0;
                                  const cycles = parseInt(invoice.penalty_count) || 1;
                                  penaltyAmount = unit > 0 ? (unit * cycles) : Math.max(0, currentTotal - baseFee);
                              }
                              
                              const baseAfterConcession = currentTotal - penaltyAmount;
                              const discountAmount = Math.max(0, baseFee - baseAfterConcession);

                              return (
                              <div key={invoice.id} className="p-4 flex flex-col gap-3">
                                  <div className="flex items-baseline justify-between gap-3">
                                      <div className="min-w-0">
                                          <p className="font-extrabold text-slate-900 text-sm leading-snug">{invoice.fee_category}</p>
                                          <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                                              {t('paid_label')}: {new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                          </p>
                                      </div>
                                      <p className="font-black text-emerald-600 text-xl tracking-tight tabular-nums shrink-0 leading-none">
                                          ₹{currentTotal.toLocaleString('en-IN')}
                                      </p>
                                  </div>

                                  {(discountAmount > 0 || penaltyAmount > 0 || invoice.concession_remarks) && (
                                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                          {discountAmount > 0 ? (
                                              <span className="font-bold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                          ) : (
                                              <span className="font-semibold text-slate-500">Base ₹{baseFee.toLocaleString('en-IN')}</span>
                                          )}
                                          {penaltyAmount > 0 && (
                                              <span className="font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100">
                                                  + ₹{penaltyAmount.toLocaleString('en-IN')} Fine
                                              </span>
                                          )}
                                          {invoice.concession_remarks && (
                                              <span className="font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100">
                                                  {invoice.concession_remarks}
                                              </span>
                                          )}
                                      </div>
                                  )}

                                  <div className="flex justify-between items-center bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                                      <span className="text-emerald-600 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                                          <FaCheckCircle className="text-xs" /> {t('verified_status')}
                                      </span>
                                      <button type="button" onClick={() => downloadReceipt(invoice)} className="bg-white border border-slate-200 text-slate-700 font-bold text-xs px-3.5 py-1.5 rounded-lg active:scale-95 transition-transform shadow-2xs">
                                          {t('download_pdf_btn')}
                                      </button>
                                  </div>
                              </div>
                          )})}
                      </div>
                  </>
              )}
          </div>
      </div>

      {/* STUDENT WALLET HISTORY MODAL */}
      {/* ARREARS ITEMIZED BREAKDOWN MODAL */}
      {mounted && showArrearsBreakdownModal && arrearsData && createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[85vh] flex flex-col">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                          <h3 className="text-base sm:text-lg font-black text-slate-900">
                              Previous Year Fee Breakdown
                          </h3>
                          <p className="text-xs font-semibold text-slate-500">
                              Itemized past session unpaid invoices
                          </p>
                      </div>
                      <button
                          type="button"
                          onClick={() => setShowArrearsBreakdownModal(false)}
                          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      >
                          <FaTimes className="text-base" />
                      </button>
                  </div>

                  <div className="overflow-y-auto space-y-2.5 pr-1 custom-scrollbar flex-1">
                      {arrearsData.past_arrears.invoices.map((inv) => (
                          <div key={inv.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between gap-3">
                              <div>
                                  <div className="flex items-center gap-2">
                                      <span className="font-mono text-[11px] font-bold text-slate-500 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                                          INV-#{inv.id}
                                      </span>
                                      <span className="text-xs font-bold text-slate-900">
                                          {inv.fee_category}
                                      </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-1">
                                      Session {inv.session_name || '2026'} • Due: {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : '—'}
                                  </p>
                                  {inv.concession_remarks && (
                                      <p className="text-[10px] text-amber-700 mt-0.5 italic">
                                          {inv.concession_remarks}
                                      </p>
                                  )}
                              </div>
                              <div className="text-right shrink-0">
                                  <span className="text-xs sm:text-sm font-black text-slate-900 tabular-nums block">
                                      ₹{parseFloat(inv.amount).toLocaleString('en-IN')}
                                  </span>
                                  <span className="text-[10px] font-bold text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 inline-block mt-0.5">
                                      Pending
                                  </span>
                              </div>
                          </div>
                      ))}
                  </div>

                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">Total Arrears Payable:</span>
                      <span className="text-base sm:text-lg font-black text-orange-600 tabular-nums">
                          ₹{Number(arrearsData.past_arrears.total_arrears).toLocaleString('en-IN')}
                      </span>
                  </div>

                  <div className="flex gap-2">
                      <button
                          type="button"
                          onClick={() => setShowArrearsBreakdownModal(false)}
                          className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-700 hover:bg-slate-50"
                      >
                          Close
                      </button>
                      {liveFeatures?.student_portal_fees?.allow_online_payments && (
                          <button
                              type="button"
                              onClick={() => {
                                  setShowArrearsBreakdownModal(false);
                                  openArrearsPaymentModal();
                              }}
                              className="flex-1 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 font-extrabold text-xs text-white shadow-sm"
                          >
                              Pay Online Now
                          </button>
                      )}
                  </div>
              </div>
          </div>,
          document.body
      )}

      {mounted && showHistoryModal && createPortal(
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-md p-0 sm:p-4">
              <div className="glass-panel w-full max-w-md mx-auto rounded-t-[2rem] sm:rounded-3xl shadow-2xl flex flex-col max-h-[85vh] animate-modal-slide overflow-hidden border border-white/40 relative">
                  <div className="p-5 border-b border-slate-200/50 shrink-0 relative flex justify-between items-center bg-gradient-to-r from-teal-50 to-emerald-50">
                      <div className="absolute top-2.5 left-1/2 transform -translate-x-1/2 w-12 h-1.5 bg-slate-300/80 rounded-full sm:hidden" />
                      <h3 className="text-lg font-black text-teal-900 mt-2 sm:mt-0 tracking-tight flex items-center gap-2">
                          <FaWallet className="text-xl text-teal-600" /> {t('wallet_history_modal_title')}
                      </h3>
                      <button type="button" onClick={closeHistoryModal} className="text-slate-400 hover:text-teal-600 text-xl mt-2 sm:mt-0 font-black active:scale-90 transition-transform"><FaTimes /></button>
                  </div>
                  <div className="p-0 overflow-y-auto flex-1 custom-scrollbar bg-slate-50/50">
                      {walletHistory.length === 0 ? (
                          <div className="py-16 text-center text-slate-400">
                              <div className="text-5xl mb-4 opacity-40 flex justify-center"><FaHistory /></div>
                              <p className="font-bold text-sm tracking-wide">{t('no_history_yet')}</p>
                          </div>
                      ) : (
                          <div className="divide-y divide-slate-100">
                              {walletHistory.map(log => (
                                  <div key={log.id} className="p-4 sm:p-5 bg-white hover:bg-teal-50/30 transition-colors">
                                      <div className="flex justify-between items-start mb-2">
                                          <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${log.type?.toLowerCase() === 'credit' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                              {log.type?.toLowerCase() === 'credit' ? <FaArrowUp className="text-xs" /> : <FaArrowDown className="text-xs" />} 
                                              {log.type?.toLowerCase() === 'credit' ? t('added_to_wallet', 'Added to Wallet') : t('used_from_wallet', 'Used from Wallet')}
                                          </span>
                                          <span className="text-[11px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-md">
                                              {new Date(log.created_at).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                          </span>
                                      </div>
                                      
                                      <div className="flex justify-between items-end tabular-nums">
                                          <p className={`font-black text-2xl tracking-tight ${log.type?.toLowerCase() === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                                              ₹{Math.abs(parseFloat(log.amount)).toLocaleString('en-IN')}
                                          </p>
                                          <div className="text-right">
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Balance Left</p>
                                              <p className={`font-black text-sm ${log.runningBalance >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                                                  {log.runningBalance >= 0 ? '+' : '-'} ₹{Math.abs(log.runningBalance).toLocaleString('en-IN')}
                                              </p>
                                          </div>
                                      </div>
                                      <p className="text-xs sm:text-sm font-medium text-slate-600 mt-2 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">{log.remarks}</p>
                                  </div>
                              ))}
                          </div>
                      )}
                  </div>
              </div>
          </div>
      , document.body)}

      {/* PREMIUM GLASSMORPHISM QR / PAYMENT MODAL */}
      {mounted && selectedInvoices.length >= 0 && isBulkPayment !== null && window.location.hash === '#pay' && createPortal(
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-md p-0 sm:p-4">
              <div className="glass-panel w-full max-w-md mx-auto rounded-t-[2rem] sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] animate-modal-slide overflow-hidden border border-white/40 relative">
                  
                  <div className="p-5 border-b border-slate-200/50 shrink-0 relative flex justify-between items-center bg-white/60">
                      <div className="absolute top-2.5 left-1/2 transform -translate-x-1/2 w-12 h-1.5 bg-slate-300/80 rounded-full sm:hidden" />
                      <h3 className="text-lg font-black text-slate-900 mt-2 sm:mt-0 tracking-tight">
                          {hasRazorpay ? t('secure_checkout_modal_title') : hasUPI ? t('scan_pay_modal_title') : t('fee_details_modal_title')}
                      </h3>
                      <button type="button" onClick={closePaymentModal} className="text-slate-400 hover:text-slate-800 text-xl mt-2 sm:mt-0 font-black active:scale-90 transition-transform"><FaTimes /></button>
                  </div>

                  <div className="p-5 sm:p-6 overflow-y-auto flex-1 custom-scrollbar">
                      {paymentSuccess ? (
                          <div className="text-center py-8">
                              <div className="w-24 h-24 bg-gradient-to-tr from-emerald-100 to-emerald-50 text-emerald-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-inner animate-bounce border border-emerald-200">
                                  <FaCheck />
                              </div>
                              <h3 className="text-2xl font-black text-slate-900 tracking-tight">{t('payment_logged_success_title')}</h3>
                              <p className="text-slate-500 mt-3 text-sm font-medium leading-relaxed px-2">{t('payment_logged_success_desc')}</p>
                          </div>
                      ) : (
                          <div className="space-y-5 text-center">
                              {isBulkPayment ? (
                                  <div className="text-left animate-fade-in">
                                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 mb-4 flex items-center gap-3.5">
                                          <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center text-indigo-600 shrink-0 shadow-xs border border-slate-100">
                                              <FaFileInvoiceDollar className="text-xl" />
                                          </div>
                                          <div>
                                              <p className="font-black text-slate-900 text-base leading-tight">Advance Settlement</p>
                                              <p className="text-xs text-slate-500 font-medium mt-0.5">Select the fees you want to pay now.</p>
                                          </div>
                                      </div>

                                      <div className="max-h-[34vh] overflow-y-auto custom-scrollbar border border-slate-200 rounded-2xl mb-4 bg-slate-50/50">
                                          <table className="w-full text-sm">
                                              <thead className="bg-white border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-400 sticky top-0 z-10">
                                                  <tr>
                                                      <th className="p-3 text-center w-12">Inc.</th>
                                                      <th className="p-3 text-left">Fee Description</th>
                                                      <th className="p-3 text-right">Amount</th>
                                                  </tr>
                                              </thead>
                                              <tbody className="divide-y divide-slate-100 bg-white">
                                                  {bulkAvailableInvoices.map((inv, idx) => {
                                                      const isSelected = selectedInvoices.some(i => i.id === inv.id);
                                                      return (
                                                      <tr 
                                                          key={idx} 
                                                          onClick={() => toggleInvoiceSelection(inv)}
                                                          className={`transition-all duration-150 cursor-pointer ${isSelected ? 'bg-indigo-50/40' : 'opacity-60 hover:opacity-100'}`}
                                                      >
                                                          <td className="p-3 text-center align-middle">
                                                              <div className={`w-5 h-5 mx-auto rounded flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 border border-slate-300'}`}>
                                                                  {isSelected && <FaCheck className="text-[10px]" />}
                                                              </div>
                                                          </td>
                                                          <td className="p-3 font-bold text-slate-800 text-xs sm:text-sm">{inv.fee_category}</td>
                                                          <td className="p-3 text-right font-black text-slate-900 tabular-nums">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</td>
                                                      </tr>
                                                      );
                                                  })}
                                              </tbody>
                                          </table>
                                      </div>

                                      <div className="flex justify-between items-center bg-slate-900 p-4 rounded-2xl text-white shadow-md">
                                          <div>
                                              <span className="font-bold text-[10px] uppercase tracking-wider text-slate-400 block">Total Payable</span>
                                              <span className="text-xs text-slate-300 font-medium">{selectedInvoices.length} invoice(s) selected</span>
                                          </div>
                                          <span className="font-black text-3xl tracking-tight tabular-nums text-emerald-400">
                                              ₹{totalAmountToPay.toLocaleString('en-IN')}
                                          </span>
                                      </div>
                                  </div>
                              ) : (
                                  selectedInvoices.length > 0 && (
                                      <div className="bg-gradient-to-b from-blue-50 to-white p-5 rounded-2xl border border-blue-100 relative overflow-hidden">
                                          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-indigo-500" />
                                          <p className="text-xs font-black text-blue-600 uppercase tracking-wider mb-1.5">{displayCategory}</p>
                                          {totalOriginalToPay > totalAmountToPay ? (
                                              <>
                                                  <p className="text-sm font-bold text-slate-400 line-through mb-1 tabular-nums">₹{totalOriginalToPay.toLocaleString('en-IN')}</p>
                                                  <p className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight tabular-nums leading-none">₹{totalAmountToPay.toLocaleString('en-IN')}</p>
                                                  {selectedInvoices[0].concession_remarks && <p className="text-[10px] font-bold text-amber-700 mt-3 bg-amber-50 px-2.5 py-1 rounded-lg inline-block border border-amber-100">{selectedInvoices[0].concession_remarks}</p>}
                                              </>
                                          ) : (
                                              <p className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight tabular-nums">₹{totalAmountToPay.toLocaleString('en-IN')}</p>
                                          )}
                                      </div>
                                  )
                              )}

                              {selectedInvoices.length === 0 ? (
                                  <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center">
                                      <FaExclamationTriangle className="text-3xl text-red-400 mx-auto mb-2" />
                                      <p className="text-sm font-black text-red-600">Please select at least one fee to proceed.</p>
                                  </div>
                              ) : hasRazorpay ? (
                                  <div className="pt-2 relative group">
                                      <button 
                                          type="button"
                                          onClick={handleAutomatedPayment}
                                          disabled={paymentProcessing || selectedInvoices.length === 0}
                                          className="relative w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-700 p-4 rounded-2xl transition-all active:scale-[0.98] shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                          <div className="flex items-center gap-3.5">
                                              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 w-11 h-11 rounded-full flex items-center justify-center text-white text-lg font-black shrink-0">
                                                  {paymentProcessing ? <FaHourglassHalf className="animate-spin" /> : <FaRupeeSign />}
                                              </div>
                                              <div className="text-left">
                                                  <p className="text-[10px] font-black text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                                                      <span className="h-2 w-2 rounded-full bg-blue-500 inline-block" />
                                                      {t('payment_methods_accepted')}
                                                  </p>
                                                  <p className="text-base font-black text-white tracking-wide">
                                                      {paymentProcessing ? t('opening_gateway_status') : t('pay_online_instantly_btn')}
                                                  </p>
                                              </div>
                                          </div>
                                          <FaChevronRight className="text-slate-400 text-lg mr-1" />
                                      </button>
                                      
                                      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 mt-4 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                                          <span className="flex items-center gap-1.5"><FaShieldAlt className="text-emerald-500 text-xs" /> {t('secure_100_percent')}</span>
                                          <span className="text-slate-300">•</span>
                                          <span className="flex items-center gap-1.5"><FaBolt className="text-blue-500 text-xs" /> {t('instant_digital_receipt')}</span>
                                      </div>
                                  </div>
                              ) : hasUPI ? (
                                  <>
                                      <div className="relative mx-auto inline-block p-4 bg-white rounded-3xl shadow-md border border-slate-100">
                                          {!qrLoaded && (
                                              <div className="absolute inset-4 shimmer-effect rounded-2xl z-10 flex items-center justify-center">
                                                  <div className="w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
                                              </div>
                                          )}
                                          <img 
                                              src={qrCodeUrl} 
                                              alt="UPI QR" 
                                              onLoad={() => setQrLoaded(true)}
                                              className={`w-48 h-48 sm:w-52 sm:h-52 rounded-xl transition-opacity duration-500 relative z-20 ${qrLoaded ? 'opacity-100' : 'opacity-0'}`} 
                                          />
                                      </div>

                                      <div className="grid grid-cols-2 gap-3">
                                          <button onClick={copyUPI} type="button" className={`flex flex-col items-center justify-center p-3 rounded-2xl border ${copied ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-white border-slate-200 text-slate-700'} transition-all active:scale-95`}>
                                              <div className="text-xl mb-1">{copied ? <FaCheck /> : <FaCopy />}</div>
                                              <span className="text-[10px] font-black uppercase tracking-wider">{copied ? t('copied_success') : t('copy_upi_id')}</span>
                                          </button>
                                          <button onClick={() => downloadBrandedQR(qrCodeUrl, totalAmountToPay, displayCategory)} disabled={qrDownloading || !qrLoaded} type="button" className="flex flex-col items-center justify-center p-3 rounded-2xl border bg-white border-slate-200 text-slate-700 transition-all active:scale-95 disabled:opacity-50">
                                              <div className="text-xl mb-1">{qrDownloading ? <FaHourglassHalf className="animate-spin" /> : <FaDownload />}</div>
                                              <span className="text-[10px] font-black uppercase tracking-wider">{qrDownloading ? t('saving_qr') : t('save_qr_card')}</span>
                                          </button>
                                      </div>

                                      <div className="bg-emerald-50/80 border border-emerald-100 text-emerald-800 text-xs font-bold p-3 rounded-xl">
                                          {t('reg_no_embedded_start')} (<strong className="text-emerald-900">{student.registration_no}</strong>) {t('reg_no_embedded_end')}
                                      </div>
                                  </>
                              ) : (
                                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center">
                                      <div className="w-14 h-14 bg-white shadow-xs rounded-full flex items-center justify-center text-2xl mx-auto mb-3 border border-slate-100 text-slate-400"><FaBuilding /></div>
                                      <h4 className="text-base font-black text-slate-800 mb-1.5">{t('counter_payment_only_title')}</h4>
                                      <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">{t('counter_payment_desc')}</p>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>

                  {!paymentSuccess && !hasRazorpay && hasUPI && selectedInvoices.length > 0 && (
                      <div className="p-4 sm:p-5 bg-white border-t border-slate-200/70 shrink-0">
                          <button 
                              type="button"
                              onClick={handleSubmitPaymentDetails}
                              disabled={paymentProcessing}
                              className="w-full font-black py-3.5 rounded-2xl shadow-md transition-all active:scale-[0.98] text-white bg-slate-900 hover:bg-black disabled:opacity-50 text-sm tracking-wide flex items-center justify-center gap-2"
                          >
                              {paymentProcessing ? <><FaHourglassHalf className="animate-spin" /> {t('logging_payment_status')}</> : <><FaCheckCircle /> {t('i_have_paid_btn')}</>}
                          </button>
                      </div>
                  )}
              </div>
          </div>
      , document.body)}

    </div>
  );
}