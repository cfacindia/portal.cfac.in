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
  
  // Payment Modal State
  const [selectedInvoices, setSelectedInvoices] = useState([]);
  const [bulkAvailableInvoices, setBulkAvailableInvoices] = useState([]); 
  const [isBulkPayment, setIsBulkPayment] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrLoaded, setQrLoaded] = useState(false);
  const [qrDownloading, setQrDownloading] = useState(false);

  // --- NEW: BREAKDOWN UI STATE ---
  const [showBreakdownFor, setShowBreakdownFor] = useState(null);

  // STUDENT WALLET STATES
  const [walletHistory, setWalletHistory] = useState([]);
  const [liveWalletBalance, setLiveWalletBalance] = useState(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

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
  }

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

  // ALL DUES
  const allPendingInvoices = invoices.filter(inv => inv.status === 'Pending');
  
  // CURRENT MONTH DUES
  const pendingInvoices = allPendingInvoices.filter(inv => {
      if (!inv.due_date) return true; 
      const dueDate = new Date(inv.due_date);
      return dueDate <= endOfCurrentMonth;
  });

  const futureInvoices = allPendingInvoices.filter(inv => inv.due_date && new Date(inv.due_date) > endOfCurrentMonth);
  const hasFutureDues = futureInvoices.length > 0;
  
  const processingInvoices = invoices.filter(i => i.status === 'Processing');
  const paidInvoices = invoices.filter(i => i.status === 'Paid');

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
        @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-5px); }
            100% { transform: translateY(0px); }
        }
        .animate-modal-slide { 
            animation: slideUpModal 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; 
        }
        .animate-float {
            animation: float 3s ease-in-out infinite;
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
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
      `}} />

      {/* HEADER */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
          <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                  <h2 className="text-3xl font-black tracking-tight">{t('fee_management_title')}</h2>
                  <p className="text-blue-200 mt-2 font-medium">{t('track_and_pay_fees_desc')}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md border border-white/20 p-5 rounded-2xl text-center min-w-[200px] shadow-sm">
                  <p className="text-xs uppercase tracking-widest text-blue-200 font-bold mb-1">{t('current_outstanding_label')}</p>
                  <p className="text-3xl font-black text-white">
                      <FaRupeeSign className="inline-block text-xl mb-1 opacity-70" />
                      {pendingInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0).toLocaleString('en-IN')}
                  </p>
              </div>
          </div>
      </div>

      {/* STUDENT WALLET WIDGET */}
      <div className="bg-gradient-to-r from-teal-50 to-emerald-50 rounded-3xl p-6 md:p-8 shadow-sm border border-teal-100 flex flex-col sm:flex-row items-center justify-between gap-6 relative overflow-hidden group transition-all duration-300 hover:shadow-md">
          <FaWallet className="absolute -right-10 -top-10 text-9xl text-teal-500 opacity-5 transform group-hover:scale-110 group-hover:rotate-12 transition-transform duration-700 pointer-events-none" />
          
          <div className="flex items-center gap-5 relative z-10 w-full sm:w-auto">
              <div className="w-16 h-16 bg-white rounded-full shadow-[0_8px_20px_rgba(20,184,166,0.15)] flex items-center justify-center text-3xl shrink-0 border border-teal-50 animate-float text-teal-500">
                  <FaWallet />
              </div>
              <div>
                  <h3 className="text-lg font-black text-teal-900 tracking-tight">{t('student_wallet_title')}</h3>
                  {liveWalletBalance === 0 ? (
                      <p className="text-teal-600 font-bold text-sm mt-0.5">{t('wallet_cleared')}</p>
                  ) : liveWalletBalance > 0 ? (
                      <p className="text-emerald-600 font-black text-2xl tracking-tighter drop-shadow-sm mt-0.5">
                          + <FaRupeeSign className="inline-block text-base mb-1" />{liveWalletBalance.toLocaleString('en-IN')} 
                          <span className="text-[10px] font-black text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md ml-2 uppercase tracking-widest align-middle border border-emerald-200">{t('saved_badge')}</span>
                      </p>
                  ) : (
                      <p className="text-red-500 font-black text-2xl tracking-tighter drop-shadow-sm mt-0.5">
                          - <FaRupeeSign className="inline-block text-base mb-1" />{Math.abs(liveWalletBalance).toLocaleString('en-IN')} 
                          <span className="text-[10px] font-black text-red-700 bg-red-100/80 px-2 py-0.5 rounded-md ml-2 uppercase tracking-widest align-middle border border-red-200">{t('shortfall_badge')}</span>
                      </p>
                  )}
              </div>
          </div>

          <button onClick={openHistoryModal} className="relative z-10 w-full sm:w-auto bg-white/80 backdrop-blur-sm hover:bg-white text-teal-700 border border-teal-200 font-bold text-sm px-6 py-3 rounded-xl shadow-sm transition-all duration-300 hover:shadow active:scale-95 flex items-center justify-center gap-2 group">
              <FaHistory className="text-lg transition-transform group-hover:-translate-y-0.5" /> {t('wallet_history_btn')}
          </button>
      </div>

      {/* PROFESSIONAL "PAY IN ADVANCE" CARD */}
      {hasFutureDues && allPendingInvoices.length > 1 && liveFeatures?.student_portal_fees?.allow_online_payments && (
          <div 
              onClick={() => openPaymentModal(allPendingInvoices, true)}
              className="group relative bg-white rounded-3xl p-1 shadow-sm hover:shadow-xl transition-all duration-500 cursor-pointer overflow-hidden border border-slate-200"
          >
              <div className="absolute top-0 right-0 -mt-4 -mr-4 w-40 h-40 bg-gradient-to-br from-indigo-400 to-purple-400 rounded-full blur-3xl opacity-10 group-hover:opacity-30 transition-opacity duration-500 pointer-events-none"></div>
              
              <div className="relative bg-white rounded-[1.4rem] p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 z-10">
                  <div className="flex items-start md:items-center gap-4 sm:gap-5">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-2xl bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-300">
                          <FaFileInvoiceDollar className="text-xl sm:text-2xl text-indigo-600" />
                      </div>
                      <div>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1">
                              <h4 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">{t('pay_in_advance_title', 'Pay in Advance')}</h4>
                              <span className="bg-indigo-50 text-indigo-700 text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-widest flex items-center gap-1.5 border border-indigo-100 shadow-sm">
                                  <FaStar className="text-amber-400 text-xs" /> {t('flexible_badge', 'Flexible')}
                              </span>
                          </div>
                          <p className="text-xs sm:text-sm font-medium text-slate-500 leading-relaxed max-w-lg">
                              {t('pay_in_advance_desc', 'Select upcoming months and pay your dues in advance to avoid monthly reminders and ensure peace of mind.')}
                          </p>
                      </div>
                  </div>

                  <div className="w-full md:w-auto mt-2 md:mt-0">
                      <div className="flex items-center justify-center md:justify-end gap-2 bg-slate-900 text-white font-bold text-xs sm:text-sm px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl shadow-md group-hover:bg-indigo-600 transition-all duration-300 w-full md:w-max">
                          <span>{t('select_months_btn', 'Select Months')}</span>
                          <FaChevronRight className="text-xs group-hover:translate-x-1 transition-transform" />
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* PENDING DUES */}
      <div>
          <h3 className="text-lg font-extrabold text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-3">
              <span className="bg-red-100 text-red-600 p-2 rounded-xl text-lg shadow-sm"><FaExclamationTriangle /></span> {t('action_required_title')}
          </h3>
          
          {pendingInvoices.length === 0 && processingInvoices.length === 0 ? (
              <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-3xl text-center shadow-sm">
                  <FaCheckCircle className="text-5xl text-emerald-500 mb-3 mx-auto" />
                  <h4 className="text-xl font-bold text-emerald-800">{t('caught_up_title')}</h4>
                  <p className="text-emerald-600 mt-1 font-medium">{t('no_pending_fees_msg')}</p>
              </div>
          ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                      
                      let warningMsg = null;
                      if (!isLateFeeApplied && invoice.late_fee_amount > 0 && invoice.due_date) {
                          const d = new Date(invoice.due_date);
                          d.setDate(d.getDate() + parseInt(invoice.grace_days || 0));
                          const formattedDate = d.toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
                          const typeText = invoice.late_fee_type === 'Daily' ? 'daily ' : (invoice.late_fee_type === 'Recurring' ? 'recurring ' : '');
                          warningMsg = `Please pay by ${formattedDate} to avoid a ₹${invoice.late_fee_amount} ${typeText}late fee.`;
                      }

                      const isShowingBreakdown = showBreakdownFor === invoice.id;

                      return (
                      <div key={invoice.id} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-red-100 relative overflow-hidden group hover:shadow-md transition-shadow">
                          <div className="absolute top-0 left-0 w-2 h-full bg-red-500"></div>
                          <div className="flex justify-between items-start mb-6">
                              <div>
                                  <span className="bg-red-50 text-red-600 text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-wider mb-3 inline-block shadow-sm">{t('due_now_badge')}</span>
                                  <h4 className="text-xl font-bold text-slate-900 leading-tight">{invoice.fee_category}</h4>
                                  <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">
                                      {t('due_label')}: {invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : t('immediate_due')}
                                  </p>
                                  {warningMsg && (
                                      <p className="text-[10px] font-bold text-amber-600 mt-2 bg-amber-50 inline-block px-2 py-1 rounded border border-amber-100">
                                          <FaInfoCircle className="inline -mt-0.5 mr-1" />
                                          {warningMsg}
                                      </p>
                                  )}
                              </div>
                              <div className="text-right flex flex-col items-end">
                                  {discountAmount > 0 || penaltyAmount > 0 ? (
                                      <>
                                          {discountAmount > 0 ? (
                                              <>
                                                  <span className="text-sm font-bold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                                  <span className="text-[10px] font-bold text-emerald-600 mb-0.5">- ₹{discountAmount.toLocaleString('en-IN')} Discount</span>
                                              </>
                                          ) : (
                                              <span className="text-[10px] font-bold text-slate-400 mb-0.5">Base: ₹{baseFee.toLocaleString('en-IN')}</span>
                                          )}
                                          
                                          {penaltyAmount > 0 && (
                                              <button 
                                                  onClick={() => toggleBreakdown(invoice.id)}
                                                  className="text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded border border-red-100 mb-1 shadow-sm hover:bg-red-100 transition-colors flex items-center gap-1 active:scale-95 cursor-pointer"
                                              >
                                                  + ₹{penaltyAmount.toLocaleString('en-IN')} Late Fine <FaInfoCircle />
                                              </button>
                                          )}
                                          <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none mt-0.5">₹{currentTotal.toLocaleString('en-IN')}</p>
                                          {invoice.concession_remarks && !isShowingBreakdown && <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mt-1.5 bg-amber-50 px-2 py-0.5 rounded text-right border border-amber-100 max-w-[150px] truncate" title={invoice.concession_remarks}>{invoice.concession_remarks}</p>}
                                      </>
                                  ) : (
                                      <p className="text-3xl font-black text-slate-900 tracking-tighter">₹{currentTotal.toLocaleString('en-IN')}</p>
                                  )}
                              </div>
                          </div>

                          {isShowingBreakdown && (
                              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-5 text-xs shadow-inner animate-fade-in">
                                  <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-3">
                                      <h5 className="font-black text-slate-700 uppercase tracking-widest">Fee Calculation Breakdown</h5>
                                      <button onClick={() => toggleBreakdown(invoice.id)} className="text-slate-400 hover:text-red-500 transition-colors text-lg"><FaTimes /></button>
                                  </div>
                                  <div className="space-y-2 font-medium text-slate-600 mb-3">
                                      <div className="flex justify-between items-center">
                                          <span>Base Tuition Fee</span>
                                          <span className="font-bold text-slate-800">₹{baseFee.toLocaleString('en-IN')}</span>
                                      </div>
                                      {discountAmount > 0 && (
                                          <div className="flex justify-between items-center text-emerald-600">
                                              <span>Approved Concession</span>
                                              <span className="font-bold">- ₹{discountAmount.toLocaleString('en-IN')}</span>
                                          </div>
                                      )}
                                      {penaltyAmount > 0 && (
                                          <div className="flex justify-between items-center text-red-600">
                                              <span>Late Fine ({invoice.late_fee_type || 'Flat'} @ ₹{invoice.late_fee_amount} &times; {invoice.penalty_count || 1} {invoice.late_fee_type === 'Recurring' ? 'cycle(s)' : invoice.late_fee_type === 'Daily' ? 'day(s)' : ''})</span>
                                              <span className="font-bold">+ ₹{penaltyAmount.toLocaleString('en-IN')}</span>
                                          </div>
                                      )}
                                  </div>
                                  <div className="flex justify-between items-center pt-3 border-t border-slate-200 font-black text-slate-900 text-sm">
                                      <span>Total Amount Payable</span>
                                      <span className="text-blue-600 text-lg">₹{currentTotal.toLocaleString('en-IN')}</span>
                                  </div>
                                  {invoice.concession_remarks && (
                                      <div className="mt-3 pt-3 border-t border-slate-200/60">
                                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block mb-1">Official Remark</span>
                                          <p className="text-[10px] text-slate-600 font-semibold">{invoice.concession_remarks}</p>
                                      </div>
                                  )}
                              </div>
                          )}
                          
                          {liveFeatures?.student_portal_fees?.allow_online_payments ? (
                              <button 
                                  onClick={() => openPaymentModal(invoice, false)}
                                  className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 tracking-wide flex items-center justify-center gap-2"
                              >
                                  <FaShieldAlt /> {t('pay_now_securely_btn')}
                              </button>
                          ) : (
                              <div className="w-full bg-slate-50 text-slate-500 text-center py-3.5 rounded-xl border border-slate-200 shadow-inner">
                                  <p className="text-sm font-black text-slate-700">{t('online_payments_paused')}</p>
                                  <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5">{t('pay_at_counter_msg')}</p>
                              </div>
                          )}
                      </div>
                  )})}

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

                      const isShowingBreakdown = showBreakdownFor === invoice.id;

                      return (
                      <div key={invoice.id} className="bg-amber-50 rounded-3xl p-6 md:p-8 shadow-sm border border-amber-200 relative overflow-hidden opacity-90">
                          <div className="absolute top-0 left-0 w-2 h-full bg-amber-500"></div>
                          <div className="flex justify-between items-start mb-6">
                              <div>
                                  <span className="bg-amber-100 text-amber-700 text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-wider mb-3 inline-flex items-center gap-1.5 shadow-sm">
                                      <FaHourglassHalf /> {t('verification_in_progress_badge')}
                                  </span>
                                  <h4 className="text-xl font-bold text-slate-900 leading-tight">{invoice.fee_category}</h4>
                                  <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">{t('status_awaiting_approval')}</p>
                              </div>
                              <div className="text-right flex flex-col items-end">
                                  {discountAmount > 0 || penaltyAmount > 0 ? (
                                      <>
                                          {discountAmount > 0 ? (
                                              <>
                                                  <span className="text-sm font-bold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                                  <span className="text-[10px] font-bold text-emerald-600 mb-0.5">- ₹{discountAmount.toLocaleString('en-IN')} Discount</span>
                                              </>
                                          ) : (
                                              <span className="text-[10px] font-bold text-slate-400 mb-0.5">Base: ₹{baseFee.toLocaleString('en-IN')}</span>
                                          )}
                                          
                                          {penaltyAmount > 0 && (
                                              <button 
                                                  onClick={() => toggleBreakdown(invoice.id)}
                                                  className="text-[10px] font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded border border-red-100 mb-1 shadow-sm hover:bg-red-100 transition-colors flex items-center gap-1 active:scale-95 cursor-pointer"
                                              >
                                                  + ₹{penaltyAmount.toLocaleString('en-IN')} Late Fine <FaInfoCircle />
                                              </button>
                                          )}
                                          <p className="text-3xl font-black text-slate-900 tracking-tighter leading-none mt-0.5">₹{currentTotal.toLocaleString('en-IN')}</p>
                                          {invoice.concession_remarks && !isShowingBreakdown && <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mt-1.5 bg-amber-100/50 px-2 py-0.5 rounded text-right border border-amber-200/50 max-w-[150px] truncate" title={invoice.concession_remarks}>{invoice.concession_remarks}</p>}
                                      </>
                                  ) : (
                                      <p className="text-3xl font-black text-slate-900 tracking-tighter">₹{currentTotal.toLocaleString('en-IN')}</p>
                                  )}
                              </div>
                          </div>

                          {isShowingBreakdown && (
                              <div className="bg-white border border-amber-200 rounded-xl p-4 mb-5 text-xs shadow-inner animate-fade-in">
                                  <div className="flex justify-between items-center border-b border-amber-200 pb-2 mb-3">
                                      <h5 className="font-black text-amber-800 uppercase tracking-widest">Fee Calculation Breakdown</h5>
                                      <button onClick={() => toggleBreakdown(invoice.id)} className="text-slate-400 hover:text-red-500 transition-colors text-lg"><FaTimes /></button>
                                  </div>
                                  <div className="space-y-2 font-medium text-amber-900 mb-3">
                                      <div className="flex justify-between items-center">
                                          <span>Base Tuition Fee</span>
                                          <span className="font-bold">₹{baseFee.toLocaleString('en-IN')}</span>
                                      </div>
                                      {discountAmount > 0 && (
                                          <div className="flex justify-between items-center text-emerald-600">
                                              <span>Approved Concession</span>
                                              <span className="font-bold">- ₹{discountAmount.toLocaleString('en-IN')}</span>
                                          </div>
                                      )}
                                      {penaltyAmount > 0 && (
                                          <div className="flex justify-between items-center text-red-600">
                                              <span>Late Fine ({invoice.late_fee_type || 'Flat'} @ ₹{invoice.late_fee_amount} &times; {invoice.penalty_count || 1} {invoice.late_fee_type === 'Recurring' ? 'cycle(s)' : invoice.late_fee_type === 'Daily' ? 'day(s)' : ''})</span>
                                              <span className="font-bold">+ ₹{penaltyAmount.toLocaleString('en-IN')}</span>
                                          </div>
                                      )}
                                  </div>
                                  <div className="flex justify-between items-center pt-3 border-t border-amber-200 font-black text-amber-900 text-sm">
                                      <span>Total Amount Payable</span>
                                      <span className="text-amber-700 text-lg">₹{currentTotal.toLocaleString('en-IN')}</span>
                                  </div>
                                  {invoice.concession_remarks && (
                                      <div className="mt-3 pt-3 border-t border-amber-200/60">
                                          <span className="text-[9px] font-black text-amber-700 uppercase tracking-widest block mb-1">Official Remark</span>
                                          <p className="text-[10px] text-amber-800 font-semibold">{invoice.concession_remarks}</p>
                                      </div>
                                  )}
                              </div>
                          )}

                          <button disabled className="w-full bg-amber-200 text-amber-800 font-black py-4 rounded-xl cursor-not-allowed">
                              {t('payment_under_review_btn')}
                          </button>
                      </div>
                  )})}
              </div>
          )}
      </div>

      {/* PAST PAYMENTS */}
      <div className="pt-4">
          <h3 className="text-lg font-extrabold text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-3">
              <span className="bg-emerald-100 text-emerald-600 p-2 rounded-xl text-lg shadow-sm"><FaFileInvoiceDollar /></span> {t('payment_history_title')}
          </h3>
          
          <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
              {paidInvoices.length === 0 ? (
                  <div className="p-12 text-center text-slate-400 font-bold">{t('no_past_payments_found')}</div>
              ) : (
                  <>
                      {/* DESKTOP TABLE VIEW */}
                      <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left border-collapse whitespace-nowrap">
                              <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200">
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">{t('description_header')}</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">{t('amount_header')}</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">{t('date_paid_header')}</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest">{t('status_header')}</th>
                                      <th className="p-5 text-xs font-black text-slate-500 uppercase tracking-widest text-right">{t('receipt_header')}</th>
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
                                          <td className="p-5 font-bold text-slate-800">{invoice.fee_category}</td>
                                          <td className="p-5">
                                              {discountAmount > 0 || penaltyAmount > 0 ? (
                                                  <div className="flex flex-col">
                                                      {discountAmount > 0 ? (
                                                          <span className="text-[11px] font-bold text-slate-400 line-through">₹{baseFee.toLocaleString('en-IN')}</span>
                                                      ) : (
                                                          <span className="text-[10px] font-bold text-slate-400">Base: ₹{baseFee.toLocaleString('en-IN')}</span>
                                                      )}
                                                      
                                                      {penaltyAmount > 0 && (
                                                          <span className="text-[9px] font-bold text-red-500 bg-red-50 px-1 py-0.5 rounded w-max mt-0.5">
                                                              + ₹{penaltyAmount.toLocaleString('en-IN')} Fine
                                                          </span>
                                                      )}
                                                      
                                                      <span className="font-black text-emerald-600 text-lg mt-0.5">₹{currentTotal.toLocaleString('en-IN')}</span>
                                                      {invoice.concession_remarks && <span className="block text-[9px] font-black text-amber-600 uppercase tracking-widest mt-1 bg-amber-50 px-1.5 py-0.5 rounded w-max border border-amber-100 max-w-[150px] truncate" title={invoice.concession_remarks}>{invoice.concession_remarks}</span>}
                                                  </div>
                                              ) : (
                                                  <span className="font-black text-emerald-600 text-lg">₹{currentTotal.toLocaleString('en-IN')}</span>
                                              )}
                                          </td>
                                          <td className="p-5 text-sm font-bold text-slate-500">{new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</td>
                                          <td className="p-5">
                                              <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 text-[10px] font-black px-3 py-1.5 rounded-lg flex items-center w-max gap-1 uppercase tracking-widest">
                                                  <FaCheck /> {t('verified_status')}
                                              </span>
                                          </td>
                                          <td className="p-5 text-right">
                                              <button onClick={() => downloadReceipt(invoice)} className="bg-white border border-slate-200 text-slate-600 font-bold text-xs px-4 py-2.5 rounded-xl hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-all shadow-sm">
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
                              <div key={invoice.id} className="p-5 flex flex-col gap-4 hover:bg-slate-50 transition-colors">
                                  <div className="flex justify-between items-start">
                                      <div>
                                          <p className="font-bold text-slate-900 text-base">{invoice.fee_category}</p>
                                          <p className="text-[10px] font-black text-slate-400 mt-1 uppercase tracking-widest">
                                              {t('paid_label')}: {new Date(invoice.paid_on).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                          </p>
                                      </div>
                                      <div className="text-right">
                                          {discountAmount > 0 || penaltyAmount > 0 ? (
                                              <div className="flex flex-col items-end">
                                                  {discountAmount > 0 ? (
                                                      <p className="text-[11px] font-bold text-slate-400 line-through mb-0.5">₹{baseFee.toLocaleString('en-IN')}</p>
                                                  ) : (
                                                      <p className="text-[10px] font-bold text-slate-400 mb-0.5">Base: ₹{baseFee.toLocaleString('en-IN')}</p>
                                                  )}
                                                  
                                                  {penaltyAmount > 0 && (
                                                      <span className="text-[9px] font-bold text-red-500 bg-red-50 px-1 py-0.5 rounded mb-0.5 w-max">
                                                          + ₹{penaltyAmount.toLocaleString('en-IN')} Fine
                                                      </span>
                                                  )}
                                                  
                                                  <p className="font-black text-emerald-600 text-xl tracking-tighter leading-none mt-0.5">₹{currentTotal.toLocaleString('en-IN')}</p>
                                                  {invoice.concession_remarks && <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mt-1 bg-amber-50 px-1.5 py-0.5 rounded text-right border border-amber-100 max-w-[150px] truncate" title={invoice.concession_remarks}>{invoice.concession_remarks}</p>}
                                              </div>
                                          ) : (
                                              <p className="font-black text-emerald-600 text-xl tracking-tighter">₹{currentTotal.toLocaleString('en-IN')}</p>
                                          )}
                                      </div>
                                  </div>
                                  <div className="flex justify-between items-center bg-slate-50 p-2 pl-3 rounded-xl border border-slate-100">
                                      <span className="text-emerald-600 text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5">
                                          <FaCheckCircle className="text-sm" /> {t('verified_status')}
                                      </span>
                                      <button onClick={() => downloadReceipt(invoice)} className="bg-white border border-slate-200 text-slate-700 font-bold text-xs px-4 py-2 rounded-lg hover:text-blue-600 shadow-sm">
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
      {mounted && showHistoryModal && createPortal(
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-md p-0 sm:p-4">
              <div className="glass-panel w-full max-w-md mx-auto rounded-t-[2.5rem] sm:rounded-3xl shadow-2xl flex flex-col max-h-[85vh] animate-modal-slide overflow-hidden border border-white/40 relative">
                  <div className="p-5 border-b border-slate-200/50 shrink-0 relative flex justify-between items-center bg-gradient-to-r from-teal-50 to-emerald-50">
                      <div className="absolute top-2.5 left-1/2 transform -translate-x-1/2 w-12 h-1.5 bg-slate-300/80 rounded-full sm:hidden"></div>
                      <h3 className="text-xl font-black text-teal-900 mt-2 sm:mt-0 tracking-tight flex items-center gap-2">
                          <FaWallet className="text-2xl text-teal-600" /> {t('wallet_history_modal_title')}
                      </h3>
                      <button onClick={closeHistoryModal} className="text-slate-400 hover:text-teal-600 text-2xl mt-2 sm:mt-0 font-black active:scale-90 transition-transform"><FaTimes /></button>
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
                                  <div key={log.id} className="p-5 bg-white hover:bg-teal-50/30 transition-colors">
                                      <div className="flex justify-between items-start mb-2.5">
                                          <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg border shadow-sm flex items-center gap-1.5 ${log.type?.toLowerCase() === 'credit' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                              {log.type?.toLowerCase() === 'credit' ? <FaArrowUp className="text-xs" /> : <FaArrowDown className="text-xs" />} 
                                              {log.type?.toLowerCase() === 'credit' ? t('added_to_wallet', 'Added to Wallet') : t('used_from_wallet', 'Used from Wallet')}
                                          </span>
                                          <span className="text-[11px] font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-1 rounded-md">
                                              {new Date(log.created_at).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                          </span>
                                      </div>
                                      
                                      <div className="flex justify-between items-end">
                                          <p className={`font-black text-2xl tracking-tighter ${log.type?.toLowerCase() === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                                              ₹{Math.abs(parseFloat(log.amount)).toLocaleString('en-IN')}
                                          </p>
                                          <div className="text-right">
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Balance Left</p>
                                              <p className={`font-black text-sm ${log.runningBalance >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                                                  {log.runningBalance >= 0 ? '+' : '-'} ₹{Math.abs(log.runningBalance).toLocaleString('en-IN')}
                                              </p>
                                          </div>
                                      </div>
                                      <p className="text-sm font-medium text-slate-600 mt-2 leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">{log.remarks}</p>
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
              
              <div className="glass-panel w-full max-w-md mx-auto rounded-t-[2.5rem] sm:rounded-3xl shadow-2xl flex flex-col max-h-[92vh] animate-modal-slide overflow-hidden border border-white/40 relative">
                  
                  <div className="p-5 border-b border-slate-200/50 shrink-0 relative flex justify-between items-center bg-white/40">
                      <div className="absolute top-2.5 left-1/2 transform -translate-x-1/2 w-12 h-1.5 bg-slate-300/80 rounded-full sm:hidden"></div>
                      <h3 className="text-lg font-black text-slate-900 mt-2 sm:mt-0 tracking-tight">
                          {hasRazorpay ? t('secure_checkout_modal_title') : hasUPI ? t('scan_pay_modal_title') : t('fee_details_modal_title')}
                      </h3>
                      <button onClick={closePaymentModal} className="text-slate-400 hover:text-slate-800 text-xl mt-2 sm:mt-0 font-black active:scale-90 transition-transform"><FaTimes /></button>
                  </div>

                  <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                      
                      {paymentSuccess ? (
                          <div className="text-center py-8">
                              <div className="w-24 h-24 bg-gradient-to-tr from-emerald-100 to-emerald-50 text-emerald-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-inner animate-bounce border border-emerald-200">
                                  <FaCheck />
                              </div>
                              <h3 className="text-2xl font-black text-slate-900 tracking-tight">{t('payment_logged_success_title')}</h3>
                              <p className="text-slate-500 mt-3 text-sm font-medium leading-relaxed px-2">{t('payment_logged_success_desc')}</p>
                          </div>
                      ) : (
                          <div className="space-y-6 text-center">
                              
                              {isBulkPayment ? (
                                  <div className="text-left mb-6 animate-fade-in">
                                      <div className="bg-gradient-to-r from-slate-50 to-white p-5 rounded-2xl border border-slate-200 mb-5 flex items-center gap-4 shadow-sm">
                                          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-indigo-600 shrink-0 shadow-sm border border-slate-100">
                                              <FaFileInvoiceDollar className="text-2xl" />
                                          </div>
                                          <div>
                                              <p className="font-black text-slate-900 text-lg leading-tight">Advance Settlement</p>
                                              <p className="text-xs text-slate-500 font-medium mt-0.5">Customize your payment schedule by selecting months.</p>
                                          </div>
                                      </div>

                                      <div className="max-h-[35vh] overflow-y-auto custom-scrollbar border border-slate-200 rounded-2xl mb-5 shadow-inner bg-slate-50/50">
                                          <table className="w-full text-sm">
                                              <thead className="bg-white border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 sticky top-0 z-10 shadow-sm">
                                                  <tr>
                                                      <th className="p-4 text-center w-14">Inc.</th>
                                                      <th className="p-4 text-left">Fee Description</th>
                                                      <th className="p-4 text-right">Amount</th>
                                                  </tr>
                                              </thead>
                                              <tbody className="divide-y divide-slate-100 bg-white">
                                                  {bulkAvailableInvoices.map((inv, idx) => {
                                                      const isSelected = selectedInvoices.some(i => i.id === inv.id);
                                                      return (
                                                      <tr 
                                                          key={idx} 
                                                          onClick={() => toggleInvoiceSelection(inv)}
                                                          className={`transition-all duration-200 cursor-pointer ${isSelected ? 'bg-indigo-50/30' : 'hover:bg-slate-50 opacity-60 hover:opacity-100'}`}
                                                      >
                                                          <td className="p-4 text-center align-middle">
                                                              <div className={`w-5 h-5 mx-auto rounded flex items-center justify-center transition-colors ${isSelected ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 border border-slate-300'}`}>
                                                                  {isSelected && <FaCheck className="text-[10px]" />}
                                                              </div>
                                                          </td>
                                                          <td className="p-4 font-bold text-slate-800 text-xs sm:text-sm">{inv.fee_category}</td>
                                                          <td className="p-4 text-right font-black text-slate-900">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</td>
                                                      </tr>
                                                      );
                                                  })}
                                              </tbody>
                                          </table>
                                      </div>

                                      <div className="flex justify-between items-center bg-gradient-to-r from-slate-900 to-slate-800 p-5 rounded-2xl text-white shadow-lg border border-slate-700 relative overflow-hidden">
                                          <div className="absolute right-0 top-0 w-32 h-32 bg-white opacity-5 rounded-full transform translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>
                                          <div className="relative z-10">
                                              <span className="font-bold text-[10px] uppercase tracking-widest text-slate-400 block mb-1">Total Payable</span>
                                              <span className="text-xs text-slate-300 font-medium">{selectedInvoices.length} invoice(s) selected</span>
                                          </div>
                                          <span className="font-black text-3xl sm:text-4xl tracking-tighter drop-shadow-md relative z-10 text-emerald-400">
                                              ₹{totalAmountToPay.toLocaleString('en-IN')}
                                          </span>
                                      </div>
                                  </div>
                              ) : (
                                  selectedInvoices.length > 0 && (
                                      <div className="bg-gradient-to-b from-blue-50 to-white p-5 rounded-3xl border border-blue-100 shadow-sm relative overflow-hidden">
                                          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 to-indigo-500"></div>
                                          <p className="text-xs font-black text-blue-600 uppercase tracking-widest mb-1.5">{displayCategory}</p>
                                          {totalOriginalToPay > totalAmountToPay ? (
                                              <>
                                                  <p className="text-sm font-bold text-slate-400 line-through mb-1">₹{totalOriginalToPay.toLocaleString('en-IN')}</p>
                                                  <p className="text-5xl font-black text-slate-900 tracking-tighter drop-shadow-sm leading-none">₹{totalAmountToPay.toLocaleString('en-IN')}</p>
                                                  {selectedInvoices[0].concession_remarks && <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mt-3 bg-amber-50 px-2 py-1 rounded inline-block border border-amber-100">{selectedInvoices[0].concession_remarks}</p>}
                                              </>
                                          ) : (
                                              <p className="text-5xl font-black text-slate-900 tracking-tighter drop-shadow-sm">₹{totalAmountToPay.toLocaleString('en-IN')}</p>
                                          )}
                                      </div>
                                  )
                              )}

                              {selectedInvoices.length === 0 ? (
                                  <div className="mt-4 mb-4 p-6 bg-red-50 border border-red-200 rounded-3xl text-center shadow-inner">
                                      <FaExclamationTriangle className="text-3xl text-red-400 mx-auto mb-2" />
                                      <p className="text-sm font-black text-red-600">Please select at least one fee to proceed.</p>
                                  </div>
                              ) : hasRazorpay ? (
                                  <div className="mt-8 mb-4 relative group">
                                      <div className={`absolute -inset-1 bg-gradient-to-r from-blue-600 via-indigo-500 to-purple-600 rounded-2xl blur-md opacity-40 transition duration-500 ${paymentProcessing ? '' : 'group-hover:opacity-75 animate-pulse'}`}></div>
                                      
                                      <button 
                                          onClick={handleAutomatedPayment}
                                          disabled={paymentProcessing || selectedInvoices.length === 0}
                                          className="relative w-full flex items-center justify-between bg-slate-900 hover:bg-slate-800 border border-slate-700 p-4 rounded-2xl transition-all active:scale-95 group overflow-hidden shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
                                      >
                                          {!paymentProcessing && selectedInvoices.length > 0 && <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white/10 opacity-20 group-hover:animate-[shimmer_1.5s_infinite]"></div>}

                                          <div className="flex items-center gap-4">
                                              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 w-12 h-12 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.6)] border border-white/20 text-white text-xl font-black group-hover:scale-110 transition-all duration-700">
                                                  {paymentProcessing ? <FaHourglassHalf className="animate-spin" /> : <FaRupeeSign className="animate-pulse drop-shadow-lg" />}
                                              </div>
                                              
                                              <div className="text-left">
                                                  <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-0.5 flex items-center gap-1.5">
                                                      <span className="relative flex h-2 w-2">
                                                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                                        <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                                      </span>
                                                      {t('payment_methods_accepted')}
                                                  </p>
                                                  <p className="text-lg font-black text-white tracking-wide">
                                                      {paymentProcessing ? t('opening_gateway_status') : t('pay_online_instantly_btn')}
                                                  </p>
                                              </div>
                                          </div>
                                          
                                          <div className="text-slate-400 group-hover:text-white group-hover:translate-x-1 transition-all mr-2">
                                              <FaChevronRight className="text-xl" />
                                          </div>
                                      </button>
                                      
                                      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mt-5 text-[10px] text-slate-600 font-black uppercase tracking-widest relative z-10">
                                          <span className="flex items-center gap-1.5"><FaShieldAlt className="text-emerald-500 text-sm" /> {t('secure_100_percent')}</span>
                                          <span className="text-slate-300 hidden sm:inline">•</span>
                                          <span className="flex items-center gap-1.5"><FaBolt className="text-blue-500 text-sm" /> {t('instant_digital_receipt')}</span>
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
                                              <div className="text-2xl mb-1.5 transition-transform group-hover:-translate-y-1">{copied ? <FaCheck /> : <FaCopy />}</div>
                                              <span className="text-[10px] font-black uppercase tracking-widest">{copied ? t('copied_success') : t('copy_upi_id')}</span>
                                          </button>
                                          <button onClick={() => downloadBrandedQR(qrCodeUrl, totalAmountToPay, displayCategory)} disabled={qrDownloading || !qrLoaded} type="button" className="flex flex-col items-center justify-center p-3.5 rounded-2xl border bg-white border-slate-200 text-slate-700 hover:bg-slate-50 transition-all shadow-sm active:scale-95 disabled:opacity-50 group">
                                              <div className="text-2xl mb-1.5 transition-transform group-hover:-translate-y-1">{qrDownloading ? <FaHourglassHalf className="animate-spin" /> : <FaDownload />}</div>
                                              <span className="text-[10px] font-black uppercase tracking-widest">{qrDownloading ? t('saving_qr') : t('save_qr_card')}</span>
                                          </button>
                                      </div>

                                      <div className="bg-emerald-50/80 border border-emerald-100 text-emerald-800 text-xs font-bold p-3.5 rounded-2xl">
                                          {t('reg_no_embedded_start')} (<strong className="text-emerald-900">{student.registration_no}</strong>) {t('reg_no_embedded_end')}
                                      </div>
                                  </>
                              ) : (
                                  <div className="mt-8 mb-4 p-8 bg-slate-50 border border-slate-200 rounded-3xl text-center shadow-inner">
                                      <div className="w-16 h-16 bg-white shadow-sm rounded-full flex items-center justify-center text-3xl mx-auto mb-4 border border-slate-100 text-slate-400"><FaBuilding /></div>
                                      <h4 className="text-lg font-black text-slate-800 mb-2">{t('counter_payment_only_title')}</h4>
                                      <p className="text-sm font-medium text-slate-500 leading-relaxed">{t('counter_payment_desc')}</p>
                                  </div>
                              )}
                          </div>
                      )}
                  </div>

                  {!paymentSuccess && !hasRazorpay && hasUPI && selectedInvoices.length > 0 && (
                      <div className="p-4 sm:p-6 bg-white border-t border-slate-200/50 shrink-0">
                          <button 
                              onClick={handleSubmitPaymentDetails}
                              disabled={paymentProcessing}
                              className="w-full font-black py-4.5 rounded-2xl shadow-[0_8px_20px_rgba(15,23,42,0.15)] transition-all active:scale-95 text-white bg-slate-900 hover:bg-black disabled:opacity-50 text-base tracking-wide flex items-center justify-center gap-2"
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