"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function SchoolFeeAnalytics() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Analytics State
  const [reportViewMode, setReportViewMode] = useState('Transactions');
  const [reportTimeFilter, setReportTimeFilter] = useState('All');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [reportCourseFilter, setReportCourseFilter] = useState('All');
  const [reportModeFilter, setReportModeFilter] = useState('All'); 
  const [reportStudentStatus, setReportStudentStatus] = useState('Active');
  const [reportSort, setReportSort] = useState('Recent');
  const [selectedStudentStatement, setSelectedStudentStatement] = useState(null);
  
  // Global Search State
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Infinite Scroll State
  const [visibleCount, setVisibleCount] = useState(30);
  const observerTarget = useRef(null);

  const getImageUrl = (url) => {
      if (!url) return null;
      if (url.startsWith('http')) return url;
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      return `https://cfac.in/api${cleanPath}`;
  };

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    if (parsedSchool.features_config?.fee_approvals?.show_reports === false) {
        window.location.href = '/school-portal';
        return;
    }
    
    setSchool(parsedSchool);
    fetchInvoices(parsedSchool);
  }, []);

  const fetchInvoices = async (currentSchool) => {
    const cached = sessionStorage.getItem('cfac_inv_cache');
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            setInvoices(parsed.map(inv => ({...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'})));
            setLoading(false); 
        } catch(e) {}
    } else {
        setLoading(true);
    }

    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const cleanInvoices = rawInvoices.map(inv => ({
              ...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
          sessionStorage.setItem('cfac_inv_cache', JSON.stringify(rawInvoices));
      }
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
      const observer = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
              setVisibleCount(prev => prev + 20); 
          }
      }, { rootMargin: '150px' });

      if (observerTarget.current) observer.observe(observerTarget.current);
      return () => observer.disconnect();
  }, [reportViewMode]);

  useEffect(() => {
      setVisibleCount(30);
  }, [reportViewMode, reportTimeFilter, customStartDate, customEndDate, reportCourseFilter, reportModeFilter, reportSort, reportStudentStatus, globalSearchQuery]);

  useEffect(() => {
      if (selectedStudentStatement) {
          document.body.style.overflow = 'hidden';
      } else {
          document.body.style.overflow = '';
      }
      return () => { document.body.style.overflow = ''; };
  }, [selectedStudentStatement]);
  
  const allCourses = useMemo(() => [...new Set(invoices.map(i => i.course_name).filter(Boolean))], [invoices]);

  const isCashPayment = (inv) => {
      if (!inv) return false;
      const transactionText = (inv.transaction_id || '').toLowerCase();
      const methodText = (inv.payment_method || '').toLowerCase();

      if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_')) return false;
      if (methodText === 'upi' || transactionText.includes('premium qr')) return false;
      if (transactionText === 'waived-academic' || methodText === 'waived-academic') return false;
      return true;
  };

  const getDisplayMethod = (inv) => {
      if (inv.status !== 'Paid') return '-';
      const transactionText = (inv.transaction_id || '').toLowerCase();
      const methodText = (inv.payment_method || '').toLowerCase();

      if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_')) return 'Online Gateway';
      if (methodText === 'upi' || transactionText.includes('premium qr')) return 'UPI';
      if (transactionText === 'waived-academic') return 'Waived';
      return 'Cash';
  };

  const reportData = useMemo(() => {
      let data = [...invoices];

      if (globalSearchQuery.trim() !== '') {
          const query = globalSearchQuery.toLowerCase();
          data = data.filter(inv => 
              (inv.student_name && inv.student_name.toLowerCase().includes(query)) ||
              (inv.registration_no && inv.registration_no.toLowerCase().includes(query)) ||
              (inv.father_name && inv.father_name.toLowerCase().includes(query)) ||
              (inv.transaction_id && inv.transaction_id.toLowerCase().includes(query))
          );
      }

      if (reportStudentStatus === 'Active') {
          data = data.filter(inv => inv.enrollment_status !== 'Disabled' && inv.enrollment_status !== 'Dropped');
      } else if (reportStudentStatus === 'Disabled') {
          data = data.filter(inv => inv.enrollment_status === 'Disabled' || inv.enrollment_status === 'Dropped');
      }

      // LOCAL TIMEZONE DATE FIX
      if (reportTimeFilter !== 'All') {
          let start = new Date();
          let end = new Date();

          if (reportTimeFilter === 'Today') {
              start.setHours(0,0,0,0); end.setHours(23,59,59,999);
          } else if (reportTimeFilter === 'Week') {
              const day = start.getDay() || 7;
              start.setHours(0,0,0,0); start.setDate(start.getDate() - day + 1); end.setHours(23,59,59,999);
          } else if (reportTimeFilter === 'Month') {
              start.setDate(start.getDate() - 30);
          } else if (reportTimeFilter === 'Quarter') {
              start.setDate(start.getDate() - 90);
          } else if (reportTimeFilter === 'HalfYear') {
              start.setDate(start.getDate() - 180);
          } else if (reportTimeFilter === 'Year') {
              start.setDate(start.getDate() - 365);
          } else if (reportTimeFilter === 'Custom') {
              if (customStartDate) {
                  const [y, m, d] = customStartDate.split('-');
                  start = new Date(y, m - 1, d, 0, 0, 0, 0); 
              } else {
                  start = new Date('2000-01-01');
              }
              
              if (customEndDate) {
                  const [y, m, d] = customEndDate.split('-');
                  end = new Date(y, m - 1, d, 23, 59, 59, 999);
              } else {
                  end = new Date('2100-01-01');
                  end.setHours(23, 59, 59, 999);
              }
          }
          
          data = data.filter(inv => {
              const dateStr = inv.status === 'Paid' ? (inv.paid_on || inv.created_at) : (inv.due_date || inv.created_at);
              if (!dateStr) return true;
              const invDate = new Date(dateStr); 
              return invDate >= start && invDate <= end;
          });
      }

      if (reportCourseFilter !== 'All') data = data.filter(inv => inv.course_name === reportCourseFilter);

      if (reportModeFilter === 'Online') data = data.filter(inv => inv.status === 'Paid' && !isCashPayment(inv));
      else if (reportModeFilter === 'Cash') data = data.filter(inv => inv.status === 'Paid' && isCashPayment(inv));
      else if (reportModeFilter === 'Pending') data = data.filter(inv => inv.status === 'Pending' || inv.status === 'Processing');

      if (reportSort === 'Highest') data.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
      if (reportSort === 'Lowest') data.sort((a, b) => parseFloat(a.amount) - parseFloat(b.amount));
      if (reportSort === 'Recent') data.sort((a, b) => new Date(b.paid_on || b.due_date || 0) - new Date(a.paid_on || a.due_date || 0));

      return data;
  }, [invoices, reportTimeFilter, customStartDate, customEndDate, reportCourseFilter, reportModeFilter, reportSort, reportStudentStatus, globalSearchQuery]);

  const countUniqueTransactions = (invoicesArray) => {
      const uniqueIds = new Set();
      let standaloneCount = 0;
      
      invoicesArray.forEach(inv => {
          const txId = inv.transaction_id ? inv.transaction_id.trim() : '';
          if (txId !== '' && txId !== '-' && txId !== 'Verification Required') {
              uniqueIds.add(txId);
          } else {
              standaloneCount++;
          }
      });
      return uniqueIds.size + standaloneCount;
  };

  const stats = useMemo(() => {
      const paidData = reportData.filter(i => i.status === 'Paid');
      const unpaidData = reportData.filter(i => i.status !== 'Paid');
      const cashData = paidData.filter(i => isCashPayment(i));
      const onlineData = paidData.filter(i => !isCashPayment(i));

      return { 
          totalPaid: paidData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalUnpaid: unpaidData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalOnline: onlineData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalCash: cashData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalPaidCount: countUniqueTransactions(paidData), // Top card uses Unique Transactions
          totalUnpaidCount: unpaidData.length, 
          totalCashCount: countUniqueTransactions(cashData), // Top card uses Unique Transactions
          totalOnlineCount: countUniqueTransactions(onlineData) // Top card uses Unique Transactions
      };
  }, [reportData]);

  const studentSummaries = useMemo(() => {
      const map = {};
      reportData.forEach(inv => {
          if (!map[inv.registration_no]) {
              map[inv.registration_no] = {
                  reg_no: inv.registration_no, name: inv.student_name, father: inv.father_name, course: inv.course_name,
                  totalPaid: 0, onlinePaid: 0, cashPaid: 0, totalPending: 0,
                  paidInvs: [], onlineInvs: [], cashInvs: [], pendingCount: 0
              };
          }
          const amt = parseFloat(inv.amount);
          if (inv.status === 'Paid') {
              map[inv.registration_no].totalPaid += amt;
              map[inv.registration_no].paidInvs.push(inv);
              
              if (isCashPayment(inv)) {
                  map[inv.registration_no].cashPaid += amt;
                  map[inv.registration_no].cashInvs.push(inv);
              } else {
                  map[inv.registration_no].onlinePaid += amt;
                  map[inv.registration_no].onlineInvs.push(inv);
              }
          } else {
              map[inv.registration_no].totalPending += amt;
              map[inv.registration_no].pendingCount += 1;
          }
      });
      
      // FIXED: Student table uses total number of combined invoices/payments instead of unique transactions
      const arr = Object.values(map).map(st => ({
          ...st,
          paidCount: st.paidInvs.length,
          onlineCount: st.onlineInvs.length,
          cashCount: st.cashInvs.length
      }));

      if (reportSort === 'Highest') arr.sort((a,b) => (b.totalPaid + b.totalPending) - (a.totalPaid + a.totalPending));
      if (reportSort === 'Lowest') arr.sort((a,b) => (a.totalPaid + a.totalPending) - (b.totalPaid + b.totalPending));
      return arr;
  }, [reportData, reportSort]);

  const getTrueStudentLedger = (reg_no) => {
      const rawInvs = invoices.filter(i => i.registration_no === reg_no);
      const paidInvs = [];
      const onlineInvs = [];
      const cashInvs = [];
      let totalPaid = 0, onlinePaid = 0, cashPaid = 0, totalPending = 0;
      let pendingCount = 0;
      
      rawInvs.forEach(inv => {
          const amt = parseFloat(inv.amount);
          if (inv.status === 'Paid') {
              totalPaid += amt;
              paidInvs.push(inv);
              if (isCashPayment(inv)) { cashPaid += amt; cashInvs.push(inv); }
              else { onlinePaid += amt; onlineInvs.push(inv); }
          } else {
              totalPending += amt;
              pendingCount++;
          }
      });
      return { 
          rawInvs, totalPaid, onlinePaid, cashPaid, totalPending, 
          paidCount: paidInvs.length, // Uses total invoices/payments combined
          onlineCount: onlineInvs.length, // Uses total invoices/payments combined
          cashCount: cashInvs.length, // Uses total invoices/payments combined
          pendingCount 
      };
  };

  const generateHTMLHeader = (title) => `
      <div style="text-align: center; border-bottom: 4px solid #059669; padding-bottom: 25px; margin-bottom: 30px;">
          ${school?.logo_url ? `<img src="${getImageUrl(school.logo_url)}" style="max-height: 100px; margin-bottom: 15px; object-fit: contain;" alt="School Logo" />` : ''}
          <h1 style="font-size: 28px; font-weight: 900; color: #064e3b; margin: 0; text-transform: uppercase;">${school?.name || 'School Name'}</h1>
          <h2 style="font-size: 14px; color: #64748b; margin: 10px 0 0 0; letter-spacing: 2px; text-transform: uppercase;">${title}</h2>
      </div>
  `;
  
  const generateHTMLFooter = () => `
      <div style="margin-top: 50px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 25px;">
          <p style="margin:0 0 20px 0;">Report Generated on: ${new Date().toLocaleString('en-IN')}</p>
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;">
              <p style="margin:0; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; font-size: 10px;">Powered By</p>
              <img src="/logo 2.png" style="max-height: 45px; object-fit: contain; margin: 5px 0;" alt="CFAC Logo" />
              <p style="margin:0; font-weight: bold; color: #0f172a; font-size: 12px;">My CFAC Portal</p>
          </div>
      </div>
  `;

  const exportBulkCSV = () => {
      const headers = ['Registration No', 'Student Name', 'Father Name', 'Course', 'Fee Description', 'Amount (INR)', 'Status', 'Payment Mode', 'Transaction ID', 'Date'];
      const rows = reportData.map(inv => [
          inv.registration_no, `"${inv.student_name}"`, `"${inv.father_name}"`, `"${inv.course_name}"`, `"${inv.fee_category}"`,
          inv.amount, inv.status, inv.status === 'Paid' ? getDisplayMethod(inv) : '-', inv.transaction_id || '-',
          inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')
      ]);
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url;
      link.download = `Financial_Report_${school.code}_${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.csv`;
      link.click();
  };

  const exportBulkPDF = () => {
      const printWindow = window.open('', '_blank');
      const html = `
          <html>
          <head>
              <title>Financial Report - ${school.name}</title>
              <style>
                  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1e293b; }
                  .meta { font-size: 12px; color: #64748b; margin-top: 5px; text-align: center; }
                  .summary-grid { display: flex; justify-content: space-between; gap: 15px; margin-bottom: 30px; }
                  .stat-box { flex: 1; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; text-align: center; }
                  .stat-box p { margin: 0; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: bold; }
                  .stat-box h3 { margin: 10px 0 0 0; font-size: 20px; color: #0f172a; }
                  .count { font-size: 11px; color: #64748b; display: block; margin-top: 4px; }
                  table { width: 100%; border-collapse: collapse; font-size: 10px; }
                  th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                  th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; letter-spacing: 1px; }
                  .amount { text-align: right; font-weight: bold; }
              </style>
          </head>
          <body>
              ${generateHTMLHeader("Bulk Financial Analytics Report")}
              <p class="meta">Filters: Mode (${reportModeFilter}) | Time (${reportTimeFilter}) | Course (${reportCourseFilter}) | Status (${reportStudentStatus})</p>
              <div class="summary-grid">
                  <div class="stat-box" style="border-bottom: 3px solid #10b981;"><p>Total Revenue</p><h3>Rs. ${stats.totalPaid.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalPaidCount} Transactions)</span></div>
                  <div class="stat-box" style="border-bottom: 3px solid #3b82f6;"><p>Online</p><h3>Rs. ${stats.totalOnline.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalOnlineCount} Transactions)</span></div>
                  <div class="stat-box" style="border-bottom: 3px solid #f59e0b;"><p>Cash</p><h3>Rs. ${stats.totalCash.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalCashCount} Transactions)</span></div>
                  <div class="stat-box" style="border-bottom: 3px solid #ef4444;"><p>Pending</p><h3>Rs. ${stats.totalUnpaid.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalUnpaidCount} Invoices)</span></div>
              </div>
              <table>
                  <thead><tr><th>Student Details</th><th>Course</th><th>Description</th><th>Status / Mode</th><th>Date</th><th class="amount">Amount</th></tr></thead>
                  <tbody>
                      ${reportData.map(inv => `
                          <tr>
                              <td><strong>${inv.student_name}</strong><br/><span style="color:#64748b; font-size:9px;">${inv.registration_no}</span></td>
                              <td>${inv.course_name}</td><td>${inv.fee_category}</td>
                              <td>${inv.status}<br/><span style="color:#64748b; font-size:9px;">${inv.status === 'Paid' ? getDisplayMethod(inv) : '-'}</span></td>
                              <td>${inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')}</td>
                              <td class="amount">Rs. ${parseFloat(inv.amount).toLocaleString('en-IN')}</td>
                          </tr>`).join('')}
                  </tbody>
              </table>
              ${generateHTMLFooter()}
          </body>
          </html>
      `;
      printWindow.document.write(html); printWindow.document.close();
      setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);
  };

  const exportStudentStatementPDF = (student) => {
      const printWindow = window.open('', '_blank');
      const trueLedger = getTrueStudentLedger(student.reg_no);
      const paidInvoices = trueLedger.rawInvs.filter(i => i.status === 'Paid');
      const pendingInvoices = trueLedger.rawInvs.filter(i => i.status !== 'Paid');
      const buildTableRows = (invs) => invs.map(inv => `
          <tr>
              <td>${inv.fee_category}</td>
              <td>${inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')}</td>
              <td>${inv.status === 'Paid' ? getDisplayMethod(inv) : 'N/A'}</td>
              <td style="font-family: monospace; font-size: 9px; color: #64748b;">${inv.transaction_id || '-'}</td>
              <td class="amount">Rs. ${parseFloat(inv.amount).toLocaleString('en-IN')}</td>
          </tr>
      `).join('');

      const html = `
          <html>
          <head>
              <title>Fee Statement - ${student.name}</title>
              <style>
                  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1e293b; }
                  .student-card { background: #f8fafc; border: 1px solid #cbd5e1; padding: 20px; border-radius: 10px; margin-bottom: 30px; display: flex; justify-content: space-between; }
                  .student-card h3 { margin: 0 0 5px 0; font-size: 20px; color: #0f172a; }
                  .summary-grid { display: flex; gap: 15px; text-align: right; }
                  .summary-box { background: #ffffff; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; min-width: 100px; }
                  .summary-box h4 { margin: 0; font-size: 9px; text-transform: uppercase; color: #64748b; }
                  .summary-box h2 { margin: 5px 0 0 0; font-size: 20px; }
                  .count { font-size: 9px; color: #94a3b8; font-weight: bold; margin-top:3px; display: block; }
                  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
                  th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                  th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; }
                  .amount { text-align: right; font-weight: bold; }
              </style>
          </head>
          <body>
              ${generateHTMLHeader("Official Student Fee Ledger")}
              <div class="student-card">
                  <div>
                      <h3>${student.name}</h3>
                      <p style="margin: 0; font-size: 12px; color: #475569;"><strong>Reg No:</strong> ${student.reg_no}<br/><strong>Course:</strong> ${student.course}</p>
                  </div>
                  <div class="summary-grid">
                      <div class="summary-box" style="border-bottom: 3px solid #3b82f6;"><h4>Online Cleared</h4><h2 style="color: #3b82f6;">Rs. ${trueLedger.onlinePaid.toLocaleString('en-IN')}</h2><span class="count">${trueLedger.onlineCount} Payments</span></div>
                      <div class="summary-box" style="border-bottom: 3px solid #f59e0b;"><h4>Cash Cleared</h4><h2 style="color: #f59e0b;">Rs. ${trueLedger.cashPaid.toLocaleString('en-IN')}</h2><span class="count">${trueLedger.cashCount} Payments</span></div>
                      <div class="summary-box" style="border-bottom: 3px solid #ef4444;"><h4>Pending Dues</h4><h2 style="color: #ef4444;">Rs. ${trueLedger.totalPending.toLocaleString('en-IN')}</h2><span class="count">${trueLedger.pendingCount} Invoices</span></div>
                  </div>
              </div>
              ${pendingInvoices.length > 0 ? `
                  <h4 style="font-size: 14px; text-transform: uppercase; color: #334155;">Pending Dues</h4>
                  <table><thead><tr><th>Fee Description</th><th>Due Date</th><th>Mode</th><th>Trx ID</th><th class="amount">Amount</th></tr></thead><tbody>${buildTableRows(pendingInvoices)}</tbody></table>
              ` : '<p style="color: #10b981; font-weight: bold; text-align: center; padding: 20px; background: #ecfdf5; border-radius: 8px;">🎉 Fully cleared all pending dues!</p>'}
              ${paidInvoices.length > 0 ? `
                  <h4 style="font-size: 14px; text-transform: uppercase; color: #334155;">Payment History</h4>
                  <table><thead><tr><th>Fee Description</th><th>Date Paid</th><th>Mode</th><th>Trx ID</th><th class="amount">Amount</th></tr></thead><tbody>${buildTableRows(paidInvoices)}</tbody></table>
              ` : ''}
              ${generateHTMLFooter()}
          </body>
          </html>
      `;
      printWindow.document.write(html); printWindow.document.close();
      setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);
  };

  if (loading || !school) {
    return (
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center p-20 animate-fade-in">
            <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
            <p className="text-indigo-700 font-bold animate-pulse uppercase tracking-widest text-sm">Compiling Analytics...</p>
        </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12 relative">
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 relative overflow-hidden z-10">
        <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500"></div>
        <div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span className="text-3xl">📊</span> Fee Analytics
          </h2>
          <p className="text-slate-500 font-medium mt-1">Comprehensive financial reporting and statements.</p>
        </div>
      </div>

      <div className="space-y-6 animate-fade-in z-10 relative">
          
          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col gap-5 relative z-20">
              
              {/* TOP ACTION BAR: Toggles + Global Search + Exports */}
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div className="flex bg-slate-100 p-1 rounded-xl w-full lg:w-max border border-slate-200">
                      <button onClick={() => setReportViewMode('Transactions')} className={`flex-1 px-6 py-2 rounded-lg text-sm font-bold transition-all ${reportViewMode === 'Transactions' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Bulk Ledger</button>
                      <button onClick={() => setReportViewMode('StudentWise')} className={`flex-1 px-6 py-2 rounded-lg text-sm font-bold transition-all ${reportViewMode === 'StudentWise' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Student Statements</button>
                  </div>
                  
                  {/* NEW GLOBAL SEARCH BAR */}
                  <div className="w-full lg:flex-1 max-w-md relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <span className="text-slate-400">🔍</span>
                      </div>
                      <input 
                          type="text" 
                          value={globalSearchQuery}
                          onChange={(e) => setGlobalSearchQuery(e.target.value)}
                          placeholder="Search any student, Reg No, or Trx ID..." 
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400 text-sm"
                      />
                      {globalSearchQuery && (
                          <button onClick={() => setGlobalSearchQuery('')} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 font-bold">
                              ✕
                          </button>
                      )}
                  </div>

                  <div className="flex gap-3 w-full lg:w-auto">
                      <button onClick={exportBulkCSV} className="flex-1 lg:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-black px-5 py-2.5 rounded-xl border border-emerald-200 transition-colors flex items-center justify-center gap-2 text-sm shadow-sm">
                          <span>📗</span> Export Excel
                      </button>
                      <button onClick={exportBulkPDF} className="flex-1 lg:flex-none bg-indigo-600 hover:bg-indigo-700 text-white font-black px-5 py-2.5 rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 text-sm">
                          <span>📄</span> Print PDF
                      </button>
                  </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-5 border-t border-slate-100">
                  <div className="flex-1 min-w-[160px]">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Payment Mode</label>
                      <select value={reportModeFilter} onChange={e => setReportModeFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-indigo-700 font-black p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="All">🌍 All Fees & Dues</option>
                          <option value="Online">🌐 Online Paid Only</option>
                          <option value="Cash">💵 Cash Paid Only</option>
                          <option value="Pending">⚠️ Unpaid Dues Only</option>
                      </select>
                  </div>

                  <div className="flex-1 min-w-[160px]">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Student Status</label>
                      <select value={reportStudentStatus} onChange={e => setReportStudentStatus(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="Active">🟢 Active Students</option>
                          <option value="Disabled">🔴 Suspended / Disabled</option>
                          <option value="All">🌍 All Students</option>
                      </select>
                  </div>
                  
                  <div className="flex-1 min-w-[160px]">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Time Period</label>
                      <select value={reportTimeFilter} onChange={e => setReportTimeFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="All">All Time</option>
                          <option value="Today">Today</option>
                          <option value="Week">This Week</option>
                          <option value="Month">Last 30 Days</option>
                          <option value="Quarter">Quarterly</option>
                          <option value="Custom">Custom Range</option>
                      </select>
                  </div>

                  {reportTimeFilter === 'Custom' && (
                      <>
                          <div className="flex-1 min-w-[140px]">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Start Date</label>
                              <input type="date" value={customStartDate} onChange={e=>setCustomStartDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold p-3 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" />
                          </div>
                          <div className="flex-1 min-w-[140px]">
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">End Date</label>
                              <input type="date" value={customEndDate} onChange={e=>setCustomEndDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold p-3 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500" />
                          </div>
                      </>
                  )}

                  <div className="flex-1 min-w-[160px]">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Course / Batch</label>
                      <select value={reportCourseFilter} onChange={e => setReportCourseFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="All">All Courses</option>
                          {allCourses.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                  </div>
                  <div className="flex-1 min-w-[160px]">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Sort Amounts</label>
                      <select value={reportSort} onChange={e => setReportSort(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-bold p-3 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500">
                          <option value="Highest">Highest Amount</option>
                          <option value="Lowest">Lowest Amount</option>
                          <option value="Recent">Most Recent</option>
                      </select>
                  </div>
              </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white p-6 rounded-3xl border-b-4 border-emerald-500 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Revenue (Paid)</p>
                      <span className="bg-emerald-50 text-emerald-600 text-[10px] font-black px-2 py-0.5 rounded-md">{stats.totalPaidCount} Trx</span>
                  </div>
                  <h3 className="text-2xl lg:text-3xl font-black text-slate-900">₹{stats.totalPaid.toLocaleString('en-IN')}</h3>
              </div>
              <div className="bg-white p-6 rounded-3xl border-b-4 border-blue-500 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Online / UPI</p>
                      <span className="bg-blue-50 text-blue-600 text-[10px] font-black px-2 py-0.5 rounded-md">{stats.totalOnlineCount} Trx</span>
                  </div>
                  <h3 className="text-2xl lg:text-3xl font-black text-slate-900">₹{stats.totalOnline.toLocaleString('en-IN')}</h3>
              </div>
              <div className="bg-white p-6 rounded-3xl border-b-4 border-amber-500 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Offline Cash</p>
                      <span className="bg-amber-50 text-amber-600 text-[10px] font-black px-2 py-0.5 rounded-md">{stats.totalCashCount} Trx</span>
                  </div>
                  <h3 className="text-2xl lg:text-3xl font-black text-slate-900">₹{stats.totalCash.toLocaleString('en-IN')}</h3>
              </div>
              <div className="bg-white p-6 rounded-3xl border-b-4 border-red-500 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-1">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Pending Dues</p>
                      <span className="bg-red-50 text-red-600 text-[10px] font-black px-2 py-0.5 rounded-md">{stats.totalUnpaidCount} Invs</span>
                  </div>
                  <h3 className="text-2xl lg:text-3xl font-black text-slate-900">₹{stats.totalUnpaid.toLocaleString('en-IN')}</h3>
              </div>
          </div>

          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative z-10 w-full">
              <div className="overflow-x-auto w-full custom-scrollbar">
                  
                  {reportViewMode === 'Transactions' ? (
                      <table className="w-full text-left border-collapse min-w-[800px]">
                          <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Student Info</th>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Fee Description</th>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Status & Mode</th>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-right whitespace-nowrap">Amount (₹)</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                              {reportData.length === 0 ? (
                                  <tr><td colSpan="4" className="p-12 text-center text-slate-400 font-bold">No records found for these filters or search query.</td></tr>
                              ) : (
                                  reportData.slice(0, visibleCount).map((inv, idx) => (
                                      <tr key={`bulk-${inv.id}-${idx}`} className="hover:bg-indigo-50/30 transition-colors">
                                          <td className="p-4 align-top max-w-[200px] whitespace-normal">
                                              <p className="font-bold text-slate-900 leading-tight">
                                                  {inv.student_name}
                                                  {inv.enrollment_status === 'Disabled' && <span className="ml-2 text-[9px] bg-red-100 text-red-700 px-1 py-0.5 rounded uppercase font-black">Suspended</span>}
                                              </p>
                                              <div className="flex flex-wrap gap-1.5 items-center mt-1.5">
                                                  <span className="text-[9px] bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded whitespace-nowrap">{inv.registration_no}</span>
                                                  <span className="text-[9px] text-indigo-600 font-bold uppercase whitespace-nowrap">🎯 {inv.course_name}</span>
                                              </div>
                                          </td>
                                          <td className="p-4 align-top max-w-[200px] whitespace-normal">
                                              <p className="font-bold text-slate-700 text-sm leading-tight">{inv.fee_category}</p>
                                              <p className="text-[10px] text-slate-500 mt-1">Date: {inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')}</p>
                                          </td>
                                          <td className="p-4 align-top whitespace-nowrap">
                                              <span className={`inline-block px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest mb-1 ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : inv.status === 'Pending' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                                                  {inv.status}
                                              </span>
                                              {inv.status === 'Paid' && <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{getDisplayMethod(inv)}</p>}
                                          </td>
                                          <td className="p-4 text-right font-black text-slate-900 text-lg align-top whitespace-nowrap">
                                              ₹{parseFloat(inv.amount).toLocaleString('en-IN')}
                                          </td>
                                      </tr>
                                  ))
                              )}
                              <tr ref={observerTarget} className="h-2"></tr>
                          </tbody>
                      </table>
                  ) : (
                      <table className="w-full text-left border-collapse min-w-[800px]">
                          <thead className="bg-slate-50 border-b border-slate-200">
                              <tr>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Student</th>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest whitespace-nowrap">Course</th>
                                  <th className="p-4 text-[10px] font-black text-blue-600 uppercase tracking-widest text-right whitespace-nowrap">Online</th>
                                  <th className="p-4 text-[10px] font-black text-amber-600 uppercase tracking-widest text-right whitespace-nowrap">Cash</th>
                                  <th className="p-4 text-[10px] font-black text-red-500 uppercase tracking-widest text-right whitespace-nowrap">Pending</th>
                                  <th className="p-4 text-[10px] font-black text-slate-500 uppercase tracking-widest text-center whitespace-nowrap">Action</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                              {studentSummaries.length === 0 ? (
                                  <tr><td colSpan="6" className="p-12 text-center text-slate-400 font-bold">No records found.</td></tr>
                              ) : (
                                  studentSummaries.slice(0, visibleCount).map((student, idx) => (
                                      <tr key={`stu-${student.reg_no}-${idx}`} className="hover:bg-slate-50 transition-colors">
                                          <td className="p-4 align-top max-w-[180px] whitespace-normal">
                                              <p className="font-bold text-slate-900 leading-tight">{student.name}</p>
                                              <p className="text-[10px] bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded w-max mt-1 whitespace-nowrap">{student.reg_no}</p>
                                          </td>
                                          <td className="p-4 align-top max-w-[150px] whitespace-normal">
                                              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded inline-block leading-tight">🎯 {student.course}</span>
                                          </td>
                                          <td className="p-4 text-right align-top whitespace-nowrap">
                                              <p className="font-black text-blue-600 text-sm">₹{student.onlinePaid.toLocaleString('en-IN')}</p>
                                              {student.onlineCount > 0 && <p className="text-[9px] font-bold text-slate-400 mt-1">{student.onlineCount} Payments</p>}
                                          </td>
                                          <td className="p-4 text-right align-top whitespace-nowrap">
                                              <p className="font-black text-amber-600 text-sm">₹{student.cashPaid.toLocaleString('en-IN')}</p>
                                              {student.cashCount > 0 && <p className="text-[9px] font-bold text-slate-400 mt-1">{student.cashCount} Payments</p>}
                                          </td>
                                          <td className="p-4 text-right align-top whitespace-nowrap">
                                              <p className="font-black text-red-500 text-sm">₹{student.totalPending.toLocaleString('en-IN')}</p>
                                              {student.pendingCount > 0 && <p className="text-[9px] font-bold text-slate-400 mt-1">{student.pendingCount} Dues</p>}
                                          </td>
                                          <td className="p-4 text-center align-top whitespace-nowrap">
                                              <button onClick={() => setSelectedStudentStatement(student)} className="bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm whitespace-nowrap">
                                                  🧾 View Ledger
                                              </button>
                                          </td>
                                      </tr>
                                  ))
                              )}
                              <tr ref={observerTarget} className="h-2"></tr>
                          </tbody>
                      </table>
                  )}
              </div>
          </div>
      </div>

      {selectedStudentStatement && (() => {
          const trueLedger = getTrueStudentLedger(selectedStudentStatement.reg_no);
          const paidInvoices = trueLedger.rawInvs.filter(i => i.status === 'Paid');
          const pendingInvoices = trueLedger.rawInvs.filter(i => i.status !== 'Paid');

          const modalContent = (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex justify-center items-center p-4 sm:p-6 animate-fade-in">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
                  <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50">
                      <div>
                          <h3 className="text-xl font-black text-slate-900">Student Fee Ledger</h3>
                          <p className="text-sm text-slate-500 font-medium">Complete financial breakdown</p>
                      </div>
                      <div className="flex gap-3">
                          <button onClick={() => exportStudentStatementPDF(selectedStudentStatement)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-xl text-sm transition-colors shadow-sm flex items-center gap-2">
                              <span>📄</span> Download PDF
                          </button>
                          <button onClick={() => setSelectedStudentStatement(null)} className="text-slate-400 hover:text-red-500 text-2xl font-black w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors">✕</button>
                      </div>
                  </div>
                  <div className="p-6 md:p-8 overflow-y-auto bg-white custom-scrollbar">
                      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 mb-8 flex flex-col lg:flex-row justify-between gap-6">
                          <div>
                              <h2 className="text-2xl font-black text-slate-900 mb-1">{selectedStudentStatement.name}</h2>
                              <p className="text-sm text-slate-600 mb-1"><strong>Father's Name:</strong> {selectedStudentStatement.father}</p>
                              <div className="flex flex-wrap gap-2 mt-3">
                                  <span className="bg-white border border-slate-200 text-slate-600 text-xs font-mono font-bold px-3 py-1 rounded-lg">{selectedStudentStatement.reg_no}</span>
                                  <span className="bg-indigo-50 text-indigo-700 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-widest">🎯 {selectedStudentStatement.course}</span>
                              </div>
                          </div>
                          
                          <div className="flex flex-wrap gap-4">
                              <div className="bg-white border-b-4 border-blue-500 rounded-xl p-4 min-w-[100px] text-center shadow-sm flex-1">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Online Cleared</p>
                                  <h3 className="text-xl font-black text-blue-600">₹{trueLedger.onlinePaid.toLocaleString('en-IN')}</h3>
                                  <p className="text-[10px] font-bold text-slate-400 mt-1">{trueLedger.onlineCount} Payments</p>
                              </div>
                              <div className="bg-white border-b-4 border-amber-500 rounded-xl p-4 min-w-[100px] text-center shadow-sm flex-1">
                                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Cash Cleared</p>
                                  <h3 className="text-xl font-black text-amber-600">₹{trueLedger.cashPaid.toLocaleString('en-IN')}</h3>
                                  <p className="text-[10px] font-bold text-slate-400 mt-1">{trueLedger.cashCount} Payments</p>
                              </div>
                              <div className="bg-red-50 border-b-4 border-red-500 rounded-xl p-4 min-w-[100px] text-center shadow-sm flex-1">
                                  <p className="text-[9px] font-black text-red-400 uppercase tracking-widest mb-1">Pending Dues</p>
                                  <h3 className="text-xl font-black text-red-600">₹{trueLedger.totalPending.toLocaleString('en-IN')}</h3>
                                  <p className="text-[10px] font-bold text-slate-400 mt-1">{trueLedger.pendingCount} Invoices</p>
                              </div>
                          </div>
                      </div>

                      <h4 className="font-black text-slate-800 text-sm uppercase tracking-widest border-b-2 border-slate-100 pb-2 mb-4">Pending & Unpaid Dues</h4>
                      <table className="w-full text-left mb-8 border-collapse">
                          <thead className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                              <tr><th className="p-3 rounded-l-lg">Description</th><th className="p-3">Due Date</th><th className="p-3 text-right rounded-r-lg">Amount</th></tr>
                          </thead>
                          <tbody>
                              {pendingInvoices.length === 0 ? (
                                  <tr><td colSpan="3" className="p-6 text-center text-emerald-600 font-bold bg-emerald-50 rounded-xl">🎉 This student has fully cleared all pending dues!</td></tr>
                              ) : (
                                  pendingInvoices.map((inv, idx) => (
                                      <tr key={`stmt-pend-${inv.id}-${idx}`} className="border-b border-slate-100">
                                          <td className="p-3 font-bold text-slate-700 text-sm">{inv.fee_category}</td>
                                          <td className="p-3 text-xs text-red-500 font-bold">{inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : 'N/A'}</td>
                                          <td className="p-3 text-right font-black text-slate-900">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</td>
                                      </tr>
                                  ))
                              )}
                          </tbody>
                      </table>

                      <h4 className="font-black text-slate-800 text-sm uppercase tracking-widest border-b-2 border-slate-100 pb-2 mb-4">Verified Payment History</h4>
                      <table className="w-full text-left border-collapse">
                          <thead className="bg-slate-50 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                              <tr><th className="p-3 rounded-l-lg">Description</th><th className="p-3">Date Paid</th><th className="p-3">Mode & Trace</th><th className="p-3 text-right rounded-r-lg">Amount</th></tr>
                          </thead>
                          <tbody>
                              {paidInvoices.length === 0 ? (
                                  <tr><td colSpan="4" className="p-6 text-center text-slate-400 font-bold">No payment history found.</td></tr>
                              ) : (
                                  paidInvoices.map((inv, idx) => (
                                      <tr key={`stmt-paid-${inv.id}-${idx}`} className="border-b border-slate-100">
                                          <td className="p-3 font-bold text-slate-700 text-sm">{inv.fee_category}</td>
                                          <td className="p-3 text-xs text-slate-500 font-bold">{new Date(inv.paid_on).toLocaleDateString('en-IN')}</td>
                                          <td className="p-3"><span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-1 rounded font-bold uppercase">{getDisplayMethod(inv)}</span> <span className="text-[10px] font-mono text-slate-400 block mt-1 truncate max-w-[150px]">{inv.transaction_id || '-'}</span></td>
                                          <td className="p-3 text-right font-black text-emerald-600">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</td>
                                      </tr>
                                  ))
                              )}
                          </tbody>
                      </table>
                  </div>
              </div>
          </div>
          );

          if (typeof document !== 'undefined') {
              return createPortal(modalContent, document.body);
          }
          return null;
      })()}
    </div>
  );
}