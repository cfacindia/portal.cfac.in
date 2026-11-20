"use client";

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportSchoolLedgerToExcel } from "./excel-export";
import { 
  ArrowLeft, FileText, Loader2, Download, 
  FileSpreadsheet, Building2, ChevronDown, 
  ChevronRight, CornerDownRight, AlertCircle,
  ArrowDownLeft, ArrowUpRight, ReceiptText
} from "lucide-react";

// Helper function to safely load image and extract natural dimensions
const getImageFromUrl = (url) => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = url;
    });
};

export default function SchoolFinancialStatement() {
    const [school, setSchool] = useState(null);
    const [ledgerData, setLedgerData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedRows, setExpandedRows] = useState(new Set());
    
    // Infinite Scroll State
    const [visibleCount, setVisibleCount] = useState(15);
    const observer = useRef();

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        fetchLedgerData(parsedSchool.id);
    }, []);

    const fetchLedgerData = async (schoolId) => {
        try {
            const res = await fetch(`http://localhost:5000/api/school/${schoolId}/financial-statement`);
            if (res.ok) {
                const data = await res.json();
                setLedgerData(data);
            } else {
                console.error("Failed to load financial data");
            }
        } catch (error) {
            console.error("Network error while fetching financial statement", error);
        } finally {
            setLoading(false);
        }
    };

    // Infinite Scroll Observer
    const lastElementRef = useCallback(node => {
        if (loading || !ledgerData?.statement) return;
        if (observer.current) observer.current.disconnect();
        
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && visibleCount < ledgerData.statement.length) {
                setVisibleCount(prev => prev + 15);
            }
        });
        
        if (node) observer.current.observe(node);
    }, [loading, ledgerData, visibleCount]);
    
    const handleDownloadPDF = async () => {
        if (!ledgerData) return;

        try {
            const doc = new jsPDF('p', 'pt', 'a4');
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            
            const { summary, statement, account_code, fee_category } = ledgerData;
            const isCredit = summary.current_status.includes('Cr') || summary.current_status.includes('Advance');

            // Pre-load logos for the PDF
            let mainLogoImg = null;
            let footerLogoImg = null;
            try { mainLogoImg = await getImageFromUrl('/logo2.png'); } catch (e) { console.warn(e); }
            try { footerLogoImg = await getImageFromUrl('/logo-fincore.png'); } catch (e) { console.warn(e); }

            // --- 1. PROFESSIONAL HEADER SECTION ---
            if (mainLogoImg) {
                const targetHeight = 30; 
                const targetWidth = targetHeight * (mainLogoImg.width / mainLogoImg.height);
                doc.addImage(mainLogoImg, 'PNG', 40, 28, targetWidth, targetHeight);
            }

            doc.setFont("helvetica", "bold");
            doc.setFontSize(14);
            doc.setTextColor(15, 23, 42); 
            doc.text("CONTEMPORARY FOUNDATION FOR ART AND CRAFT", pageWidth - 40, 45, { align: "right" });
            
            doc.setFontSize(11);
            doc.setTextColor(79, 70, 229); 
            doc.text("STATEMENT OF ACCOUNTS", pageWidth - 40, 60, { align: "right" });

            doc.setFontSize(9);
            doc.setTextColor(100, 116, 139); 
            doc.setFont("helvetica", "normal");
            
            const textWidth = doc.getTextWidth(`${school?.name} (${school?.code})`);
            doc.setFillColor(241, 245, 249);
            doc.roundedRect(pageWidth - 40 - textWidth - 10, 66, textWidth + 10, 14, 3, 3, "F");
            doc.text(`${school?.name} (${school?.code})`, pageWidth - 45, 76, { align: "right" });

            // --- 2. SUMMARY DASHBOARD ---
            doc.setDrawColor(226, 232, 240);
            doc.setFillColor(248, 250, 252);
            doc.roundedRect(40, 95, pageWidth - 80, 90, 6, 6, "FD");

            doc.setFontSize(7);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(148, 163, 184); 
            doc.text("REGISTERED LEDGER IDENTITY", 50, 112);

            doc.setFontSize(12);
            doc.setTextColor(15, 23, 42); 
            doc.text(`${account_code} - ${school?.name}`, 50, 126);
            
            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(100, 116, 139); 
            doc.text(`Sundry Debtors / ${fee_category}`, 50, 140);

            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(1);
            doc.line(40, 148, pageWidth - 40, 148);

            const metricsHeaderY = 162;
            const metricsValueY = 175;
            
            doc.setFontSize(7);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(100, 116, 139);
            
            doc.text("OPENING BALANCE", 50, metricsHeaderY);
            doc.text("TOTAL BILLED", 160, metricsHeaderY);
            doc.text("TOTAL PAID", 270, metricsHeaderY);
            
            if (isCredit) {
                doc.setTextColor(5, 150, 105); 
            } else if (summary.current_balance > 0) {
                doc.setTextColor(225, 29, 72); 
            } else {
                doc.setTextColor(79, 70, 229); 
            }
            doc.text("OUTSTANDING BALANCE", 380, metricsHeaderY);

            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text(`Rs. ${summary.opening_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 50, metricsValueY);
            doc.text(`Rs. ${summary.total_billed.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 160, metricsValueY);
            doc.text(`Rs. ${summary.total_paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 270, metricsValueY);
            
            if (isCredit) {
                doc.setTextColor(4, 120, 87); 
            } else if (summary.current_balance > 0) {
                doc.setTextColor(190, 18, 60); 
            } else {
                doc.setTextColor(67, 56, 202); 
            }
            const balanceStr = `Rs. ${summary.current_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ${isCredit ? 'Cr' : 'Dr'}`;
            doc.text(balanceStr, 380, metricsValueY);

            // --- 3. DATA TABLE ---
            const tableColumn = ["Date", "Voucher Ref", "Particulars", "Billed (Dr)", "Paid (Cr)", "Balance"];
            const tableRows = [];

            statement.forEach(row => {
                const parts = row.particulars.split(' ||| ');
                const fullParticulars = parts.length > 1 ? `${parts[0]}\nNote: ${parts[1]}` : parts[0];
                const isOpening = row.id === 'opn-bal';

                const rowData = [
                    isOpening ? "—" : new Date(row.date).toLocaleDateString('en-IN'),
                    row.ref,
                    fullParticulars,
                    row.debit > 0 ? row.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : "",
                    row.credit > 0 ? row.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : "",
                    `${row.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ${row.balance_type}`
                ];
                tableRows.push(rowData);
            });

            autoTable(doc, {
                startY: 205, 
                head: [tableColumn],
                body: tableRows,
                theme: 'grid',
                headStyles: {
                    fillColor: [15, 23, 42],
                    textColor: [255, 255, 255],
                    fontSize: 8,
                    fontStyle: 'bold',
                    halign: 'left',
                    cellPadding: 6
                },
                bodyStyles: {
                    fontSize: 8,
                    textColor: [51, 65, 85],
                    valign: 'top',
                    cellPadding: 5
                },
                columnStyles: {
                    0: { cellWidth: 55 },
                    1: { cellWidth: 75, font: "helvetica", fontStyle: "normal" },
                    2: { cellWidth: 175 },
                    3: { halign: 'right', cellWidth: 65 },
                    4: { halign: 'right', cellWidth: 65 },
                    5: { halign: 'right', fontStyle: 'bold', textColor: [15, 23, 42], cellWidth: 80 }
                },
                alternateRowStyles: {
                    fillColor: [248, 250, 252] 
                },
                margin: { left: 40, right: 40 },
                
                didDrawPage: function (data) {
                    let footerX = 40;
                    
                    if (footerLogoImg) {
                        const targetHeight = 14;
                        const targetWidth = targetHeight * (footerLogoImg.width / footerLogoImg.height);
                        doc.addImage(footerLogoImg, 'PNG', 40, pageHeight - 34, targetWidth, targetHeight);
                        footerX += targetWidth + 8;
                    }
                    
                    doc.setFontSize(9);
                    doc.setFont("helvetica", "bold");
                    doc.setTextColor(15, 23, 42);
                    doc.text("CFAC", footerX, pageHeight - 24);
                    
                    footerX += doc.getTextWidth("CFAC") + 3;
                    
                    doc.setTextColor(37, 99, 235);
                    doc.text("FinCore", footerX, pageHeight - 24);
                    
                    footerX += doc.getTextWidth("FinCore") + 8;
                    
                    doc.setFontSize(8);
                    doc.setFont("helvetica", "normal");
                    doc.setTextColor(148, 163, 184);
                    doc.text("•  System Generated Statement", footerX, pageHeight - 24);
                    
                    const timestampStr = `Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`;
                    const pageStr = `Page ${doc.internal.getNumberOfPages()}`;
                    
                    doc.text(`${timestampStr}  |  ${pageStr}`, pageWidth - 40, pageHeight - 24, { align: "right" });
                }
            });

            // --- 4. DOWNLOAD ---
            doc.save(`Statement_of_Accounts_${school.code}.pdf`);

        } catch (error) {
            console.error("PDF Generation Error:", error);
            alert("Failed to generate PDF document. Please check console for details.");
        }
    };

    const handleDownloadExcel = async () => {
        if (!ledgerData) return;
        try {
            await exportSchoolLedgerToExcel(ledgerData, school);
        } catch (error) {
            console.error("Excel Export Error:", error);
            alert("Failed to export Excel document.");
        }
    };

    const toggleRow = (id) => {
        const newSet = new Set(expandedRows);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setExpandedRows(newSet);
    };

    if (loading) {
        return (
            <div className="w-full min-h-[100dvh] flex items-center justify-center bg-slate-50 font-sans">
                <div className="text-slate-500 font-medium flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    Loading official financial records...
                </div>
            </div>
        );
    }

    if (!ledgerData?.is_active) {
        return (
            <div className="w-full min-h-[100dvh] bg-slate-50 font-sans flex flex-col p-4 md:p-6">
                <div className="bg-white rounded-xl p-6 md:p-8 border border-amber-200 shadow-sm text-center max-w-2xl mx-auto mt-6 md:mt-10">
                    <AlertCircle className="w-10 h-10 md:w-12 md:h-12 text-amber-500 mx-auto mb-4" />
                    <h2 className="text-lg md:text-xl font-bold text-slate-900 mb-2">Ledger Not Activated</h2>
                    <p className="text-sm md:text-base text-slate-600 mb-6">
                        {ledgerData?.message || "Your financial ledger has not been activated by the CFAC administration yet. Please contact the Head Office to link your account."}
                    </p>
                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-lg text-sm border border-slate-200 shadow-sm">
                        <span>Institution ID:</span>
                        <span className="font-mono text-indigo-600">{school?.code}</span>
                    </div>
                </div>
            </div>
        );
    }

    const { summary, statement, account_code, fee_category } = ledgerData;
    const visibleStatements = statement.slice(0, visibleCount);
    
    // Dynamic Color Logic for Outstanding Balance
    const isCredit = summary.current_status.includes('Cr') || summary.current_status.includes('Advance');
    const isSettled = summary.current_balance === 0;

    let statusBg = 'bg-slate-50 border-slate-200';
    let statusText = 'text-slate-700';
    let statusLabel = 'text-slate-600';
    let statusCircle = 'bg-slate-100';
    let statusSuffix = 'text-slate-500';

    if (!isSettled) {
        if (isCredit) {
            statusBg = 'bg-emerald-50/80 border-emerald-200';
            statusText = 'text-emerald-700';
            statusLabel = 'text-emerald-600';
            statusCircle = 'bg-emerald-100';
            statusSuffix = 'text-emerald-500';
        } else {
            statusBg = 'bg-rose-50/80 border-rose-200';
            statusText = 'text-rose-700';
            statusLabel = 'text-rose-600';
            statusCircle = 'bg-rose-100';
            statusSuffix = 'text-rose-500';
        }
    }

    return (
        <div className="w-full bg-slate-50 flex flex-col font-sans sm:space-y-4">
            
            {/* ========================================= */}
            {/* DESKTOP NAV BAR */}
            {/* ========================================= */}
            <div className="hidden sm:block bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden shrink-0 mx-4 mt-4">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div onClick={() => window.history.back()} className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-500 rounded-lg transition cursor-pointer">
                            <ArrowLeft className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-bold text-slate-900 leading-tight flex items-center gap-2">
                                <FileText className="w-5 h-5 text-indigo-600" /> Institutional Financial Statement
                            </h1>
                            <p className="text-xs text-slate-500 font-medium">Real-time ledger reconciliation</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* ========================================= */}
            {/* MOBILE APP VIEW (Light, Clean, Native)    */}
            {/* ========================================= */}
            <div className="block sm:hidden bg-slate-50">
                
                {/* 1. Branding Header Area */}
                <div className="bg-white px-4 pt-6 pb-5 border-b border-slate-100 flex flex-col items-center text-center relative">
                    <div onClick={() => window.history.back()} className="absolute top-5 left-4 p-2 bg-slate-50 text-slate-600 rounded-full transition cursor-pointer active:bg-slate-100">
                        <ArrowLeft className="w-5 h-5" />
                    </div>
                    
                    <img 
                        src="/logo2.png" 
                        alt="CFAC Logo" 
                        className="h-14 w-auto mb-3 object-contain" 
                        onError={(e) => { e.target.onerror = null; e.target.src = 'https://cfac.in/logo.png'; }} 
                    />
                    <h2 className="text-[13px] font-black text-slate-900 uppercase tracking-wide leading-snug">
                        Contemporary Foundation <br/> For Art and Craft
                    </h2>
                    <h3 className="text-[11px] font-bold text-indigo-600 mt-1 uppercase tracking-wider">
                        Statement of Accounts
                    </h3>
                    
                    {/* Identity Badge */}
                    <div className="mt-4 flex flex-col items-center">
                        <div className="inline-flex items-center justify-center bg-slate-50 border border-slate-200 rounded-full px-4 py-1.5 shadow-sm">
                            <span className="text-[13px] font-bold text-slate-800">{school?.name}</span>
                        </div>
                        <p className="text-[12px] font-medium text-slate-500 mt-1.5">{fee_category}</p>
                    </div>
                    
                    {/* Export Actions */}
                    <div className="flex gap-2 mt-5">
                        <button onClick={handleDownloadExcel} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded-md text-[11px] font-bold transition">
                            <FileSpreadsheet className="w-3.5 h-3.5" /> Export Excel
                        </button>
                        <button onClick={handleDownloadPDF} className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-100 hover:bg-rose-100 rounded-md text-[11px] font-bold transition">
                            <Download className="w-3.5 h-3.5" /> Download PDF
                        </button>
                    </div>
                </div>

                {/* 2. Outstanding Balance & Summary Dashboard */}
                <div className="px-4 py-4">
                    {/* Main Balance Card (Light Theme) */}
                    <div className={`bg-white rounded-2xl p-5 border shadow-sm relative overflow-hidden transition-all duration-300 ${isCredit ? 'border-emerald-200' : 'border-rose-200'}`}>
                        <div className={`absolute top-0 right-0 w-24 h-24 rounded-bl-full -mr-4 -mt-4 opacity-10 ${isCredit ? 'bg-emerald-500' : 'bg-rose-500'}`}></div>
                        
                        <p className={`text-[10px] font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5 relative z-10 ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                            Outstanding Balance {isCredit ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                        </p>
                        <h1 className={`text-3xl font-black tracking-tight mb-0.5 relative z-10 ${isCredit ? 'text-emerald-700' : 'text-rose-700'}`}>
                            ₹{summary.current_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </h1>
                        <p className="text-slate-400 text-[10px] uppercase tracking-wide mt-1 font-medium relative z-10">
                            {isSettled ? 'Account Settled' : (isCredit ? 'Advance / In Credit' : 'Amount Due')}
                        </p>
                    </div>

                    {/* Secondary Metrics */}
                    <div className="grid grid-cols-2 gap-3 mt-3">
                        <div className="bg-white rounded-xl p-3.5 border border-slate-100 shadow-sm flex flex-col justify-center">
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Total Billed</p>
                            <p className="text-[13px] font-bold text-slate-700 font-mono">₹{summary.total_billed.toLocaleString('en-IN')}</p>
                        </div>
                        <div className="bg-white rounded-xl p-3.5 border border-slate-100 shadow-sm flex flex-col justify-center">
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Total Paid</p>
                            <p className="text-[13px] font-bold text-emerald-600 font-mono">₹{summary.total_paid.toLocaleString('en-IN')}</p>
                        </div>
                    </div>
                </div>
                
                {/* 3. Mobile Transaction List Section */}
                <div className="bg-white mt-1 border-t border-slate-100 pb-2">
                    <div className="px-5 py-3.5 bg-white flex items-center gap-2 border-b border-slate-50">
                        <ReceiptText className="w-4 h-4 text-slate-400" />
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Transaction History</span>
                    </div>

                    <div className="flex flex-col divide-y divide-slate-100">
                        {visibleStatements.length === 0 ? (
                            <div className="py-12 text-center text-slate-500 font-medium text-xs px-4">
                                No financial transactions have been recorded yet.
                            </div>
                        ) : (
                            visibleStatements.map((row, idx) => {
                                const parts = row.particulars.split(' ||| ');
                                const mainLabel = parts[0];
                                const customMemo = parts.length > 1 ? parts[1] : null;
                                const isExpanded = expandedRows.has(row.id);
                                const isOpening = row.id === 'opn-bal';
                                const hasMemo = !!customMemo;
                                
                                const isCreditTxn = row.credit > 0;
                                const isDebitTxn = row.debit > 0;
                                // Fallback to row.balance for opening balance or advance entries if debit/credit are 0
                                const amount = isCreditTxn ? row.credit : (isDebitTxn ? row.debit : row.balance);
                                const formattedAmount = amount ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : "0.00";

                                // Ref for intersection observer to trigger load more
                                const ref = idx === visibleStatements.length - 1 ? lastElementRef : null;

                                return (
                                    <div 
                                        key={idx} 
                                        ref={ref}
                                        className={`flex flex-col p-4 transition-colors cursor-pointer ${isExpanded ? 'bg-slate-50/50' : 'hover:bg-slate-50 active:bg-slate-100'}`} 
                                        onClick={() => toggleRow(row.id)}
                                    >
                                        <div className="flex justify-between items-start gap-3">
    <div className="flex items-start gap-3 overflow-hidden flex-1">
        <div className={`mt-0.5 shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-sm border ${isOpening ? 'bg-slate-100 text-slate-500 border-slate-200' : isCreditTxn ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
            {isOpening ? <Building2 className="w-5 h-5" /> : isCreditTxn ? <ArrowDownLeft className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
        </div>
        <div className="flex flex-col min-w-0 flex-1">
            <span className={`text-[13px] font-semibold leading-tight mb-1 ${isOpening ? 'text-slate-600 italic' : 'text-slate-800'} ${isExpanded ? 'whitespace-normal' : 'truncate'}`}>
                {mainLabel}
            </span>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-medium">
                <span>{isOpening ? "—" : new Date(row.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                {row.ref && !isOpening && (
                    <>
                        <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                        <span className="font-mono text-slate-400 truncate max-w-[100px]">{row.ref}</span>
                    </>
                )}
            </div>
        </div>
    </div>
                                            <div className="flex flex-col items-end shrink-0 pl-2">
        {(() => {
            const isCreditTxn = row.credit > 0;
            const isDebitTxn = row.debit > 0;
            const amount = isCreditTxn ? row.credit : (isDebitTxn ? row.debit : row.balance);
            const formattedAmount = amount ? amount.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : "0.00";

            return (
                <>
                    <span className={`text-sm font-bold font-mono tracking-tight ${isOpening ? 'text-indigo-600' : isCreditTxn ? 'text-emerald-600' : 'text-slate-800'}`}>
                        {isOpening ? `₹${formattedAmount} ${row.balance_type || ''}` : (isCreditTxn ? `+₹${formattedAmount}` : `-₹${formattedAmount}`)}
                    </span>
                    {isOpening && <span className="text-[9px] text-slate-400 font-medium">Opening Balance</span>}
                </>
            );
        })()}
    </div>
</div>
                                        
                                        {isExpanded && (
                                            <div className="mt-4 pt-4 border-t border-slate-200/60 animate-in fade-in slide-in-from-top-2 duration-300">
                                                <div className="grid grid-cols-2 gap-y-4 gap-x-4">
                                                    {!isOpening && (
                                                        <div>
                                                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Voucher Ref</p>
                                                            <p className="text-[12px] font-mono text-slate-700">{row.ref || 'N/A'}</p>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Closing Balance</p>
                                                        <p className="text-[12px] font-mono font-bold text-indigo-700">
                                                            ₹{row.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} <span className="text-[10px] font-normal text-indigo-500">{row.balance_type}</span>
                                                        </p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Billed (Debit)</p>
                                                        <p className="text-[12px] font-mono text-slate-700">{row.debit > 0 ? `₹${row.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—'}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Paid (Credit)</p>
                                                        <p className="text-[12px] font-mono text-emerald-600 font-semibold">{row.credit > 0 ? `₹${row.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}` : '—'}</p>
                                                    </div>
                                                </div>
                                                
                                                {hasMemo && (
                                                    <div className="mt-3 p-2.5 bg-indigo-50/50 rounded-lg text-[11px] text-slate-600 border border-indigo-100/50 flex items-start gap-2">
                                                        <CornerDownRight className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                                                        <span className="leading-relaxed">{customMemo}</span>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                        
                        {visibleCount < ledgerData.statement.length && (
                            <div className="py-6 flex justify-center">
                                <Loader2 className="w-5 h-5 animate-spin text-slate-300" />
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ========================================= */}
            {/* DESKTOP CONTENT BLOCK */}
            {/* ========================================= */}
            <div className="hidden sm:flex bg-white border border-slate-200 rounded-xl shadow-sm flex-1 flex-col overflow-hidden animate-in fade-in duration-300 mx-4 mb-4">
                
                <div className="px-6 py-3 border-b border-slate-200 bg-slate-50 flex justify-between items-center shrink-0">
                    <div className="text-sm font-bold text-slate-700">Statement Preview</div>
                    <div className="flex gap-2">
                        <button onClick={handleDownloadExcel} className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-md text-xs font-bold transition shadow-sm">
                            <FileSpreadsheet className="w-4 h-4" /> Export Excel
                        </button>
                        <button onClick={handleDownloadPDF} className="flex items-center gap-2 px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 rounded-md text-xs font-bold transition shadow-sm">
                            <Download className="w-4 h-4" /> Download PDF
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto p-2 md:p-4 bg-slate-100">
                    <div className="max-w-7xl w-full mx-auto bg-white border border-slate-200 shadow-md rounded-xl overflow-hidden flex flex-col min-h-full">
                        
                        <div className="p-8 border-b border-slate-200 bg-white flex flex-col md:flex-row items-start justify-between gap-6">
                            <div className="flex flex-col">
                                <img 
                                    src="/logo2.png" 
                                    alt="CFAC Logo" 
                                    className="h-14 w-auto mb-4 object-contain" 
                                    onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = 'https://cfac.in/logo.png';
                                    }} 
                                />
                            </div>
                            <div className="text-right">
                                <h2 className="text-xl font-black text-slate-900 uppercase tracking-wide">Contemporary Foundation For Art and Craft</h2>
                                <h3 className="text-sm font-bold text-indigo-600 mt-1 uppercase tracking-wider">Statement of Accounts</h3>
                                <p className="text-xs font-medium text-slate-500 mt-2 font-mono bg-slate-100 inline-block px-3 py-1 rounded-md">
                                    {school?.name} ({school?.code})
                                </p>
                            </div>
                        </div>

                        <div className="p-8 bg-slate-50/50 border-b border-slate-200">
                            <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Registered Ledger Identity</p>
                                    <p className="font-bold text-slate-800 text-xl flex items-center gap-2">
                                        <Building2 className="w-5 h-5 text-indigo-500" /> 
                                        {account_code} - {school?.name}
                                    </p>
                                    <p className="text-sm font-medium text-slate-500 mt-1">Sundry Debtors / {fee_category}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-5 border border-slate-200 bg-white rounded-xl shadow-sm">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Opening Balance</p>
                                    <p className="font-mono text-xl font-bold text-slate-800 tracking-tight">
                                        ₹{summary.opening_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                    </p>
                                </div>
                                <div className="p-5 border border-slate-200 bg-white rounded-xl shadow-sm">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Total Billed</p>
                                    <p className="font-mono text-xl font-bold text-slate-600 tracking-tight">₹{summary.total_billed.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                                </div>
                                <div className="p-5 border border-slate-200 bg-white rounded-xl shadow-sm">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Total Paid</p>
                                    <p className="font-mono text-xl font-bold text-slate-600 tracking-tight">₹{summary.total_paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                                </div>
                                <div className="p-5 border border-indigo-200 bg-indigo-50/80 rounded-xl shadow-sm relative overflow-hidden">
                                    <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-100 rounded-bl-full -mr-8 -mt-8 opacity-50"></div>
                                    <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider mb-1.5 relative z-10">Outstanding Balance</p>
                                    <p className="font-mono text-xl font-black text-indigo-700 tracking-tight relative z-10">
                                        ₹{summary.current_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                        <span className="text-[11px] ml-1.5 text-indigo-500">
                                            {isCredit ? 'Cr' : 'Dr'}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="w-full bg-white flex-1">
                            <table className="w-full text-left border-collapse text-sm table-fixed">
                                <thead className="bg-white border-b-2 border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                    <tr>
                                        <th className="py-4 px-6 w-28 whitespace-nowrap">Date</th>
                                        <th className="py-4 px-6 w-32 whitespace-nowrap">Voucher Ref</th>
                                        <th className="py-4 px-6">Particulars</th>
                                        <th className="py-4 px-6 text-right w-32 whitespace-nowrap">Billed (Dr)</th>
                                        <th className="py-4 px-6 text-right w-32 whitespace-nowrap">Paid (Cr)</th>
                                        <th className="py-4 px-6 text-right w-36 whitespace-nowrap">Balance</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
                                    {statement.length === 0 ? (
                                        <tr>
                                            <td colSpan="6" className="py-12 text-center text-slate-500 font-medium text-sm">
                                                No financial transactions have been recorded for your institution yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        statement.map((row, idx) => {
                                            const parts = row.particulars.split(' ||| ');
                                            const mainLabel = parts[0];
                                            const customMemo = parts.length > 1 ? parts[1] : null;
                                            const isExpanded = expandedRows.has(row.id);
                                            const isOpening = row.id === 'opn-bal';
                                            const isExpandable = mainLabel.length > 40 && !isOpening;

                                            return (
                                                <React.Fragment key={idx}>
                                                    <tr 
                                                        onClick={() => (customMemo || isExpandable) && toggleRow(row.id)} 
                                                        className={`
                                                            ${isOpening ? "bg-slate-50" : "hover:bg-slate-50/80 transition group"} 
                                                            ${(customMemo || isExpandable) ? "cursor-pointer" : ""}
                                                        `}
                                                    >
                                                        <td className="py-3.5 px-6 text-slate-500 font-medium align-top whitespace-nowrap">
                                                            {isOpening ? "—" : new Date(row.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' })}
                                                        </td>
                                                        <td className="py-3.5 px-6 font-mono text-[11px] text-slate-500 align-top whitespace-nowrap truncate">
                                                            {row.ref}
                                                        </td>
                                                        
                                                        <td className="py-3.5 px-6 align-top pr-4">
                                                            <div className="flex items-start gap-2 justify-between">
                                                                <span className={`
                                                                    ${isOpening ? "font-bold text-slate-700 italic" : "font-semibold text-slate-800"}
                                                                    ${isExpanded ? "whitespace-normal break-words" : "truncate max-w-[200px] sm:max-w-xs md:max-w-md"}
                                                                `} title={!isExpanded ? mainLabel : ""}>
                                                                    {mainLabel}
                                                                </span>
                                                                {(customMemo || isExpandable) && (
                                                                    <span className={`shrink-0 p-0.5 mt-0.5 rounded-md transition-colors ${isExpanded ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-100 text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-500'}`}>
                                                                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        
                                                        <td className="py-3.5 px-6 text-right font-mono text-slate-600 align-top whitespace-nowrap">
                                                            {row.debit > 0 ? row.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ""}
                                                        </td>
                                                        <td className="py-3.5 px-6 text-right font-mono text-slate-600 align-top whitespace-nowrap">
                                                            {row.credit > 0 ? row.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ""}
                                                        </td>
                                                        <td className="py-3.5 px-6 text-right font-mono font-bold text-slate-900 align-top whitespace-nowrap">
                                                            {row.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                                                            <span className="text-[10px] ml-1.5 text-slate-400 font-normal">{row.balance_type}</span>
                                                        </td>
                                                    </tr>

                                                    {customMemo && isExpanded && (
                                                        <tr className="bg-indigo-50/10 shadow-inner">
                                                            <td colSpan={2} className="border-l-[3px] border-indigo-400 bg-indigo-50/30"></td>
                                                            <td colSpan={4} className="py-4 px-6 align-top bg-indigo-50/30">
                                                                <div className="flex gap-3 items-start text-sm text-indigo-900/80">
                                                                    <CornerDownRight className="w-4 h-4 mt-0.5 shrink-0 opacity-40 text-indigo-600" />
                                                                    <span className="leading-relaxed pr-8">{customMemo}</span>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )}
                                                </React.Fragment>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-slate-50 border-t border-slate-200 py-4 px-6 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 mt-auto rounded-b-xl">
                            <div className="flex items-center gap-3">
                                <div className="flex items-center gap-2 shrink-0">
                                    <img 
                                        src="/logo-fincore.png" 
                                        alt="CFAC Icon" 
                                        className="h-5 w-auto object-contain" 
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://cfac.in/logo.png';
                                        }} 
                                    />
                                    <span className="font-extrabold text-sm tracking-tight leading-tight flex items-center">
                                        <span className="text-slate-900">CFAC</span>
                                        &nbsp;
                                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-emerald-600">
                                            FinCore
                                        </span>
                                    </span>
                                </div>
                                <div className="hidden sm:block h-4 w-px bg-slate-300"></div>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-0.5">
                                    System Generated Statement
                                </p>
                            </div>
                            <div className="flex items-center gap-2.5">
                                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-0.5">
                                    Generated: {new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                                </div>
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>

            {/* ========================================= */}
            {/* MOBILE SYSTEM FOOTER                      */}
            {/* ========================================= */}
            <div className="sm:hidden mt-auto bg-transparent py-4 px-4 flex flex-col justify-between items-center gap-2">
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
                    <div className="flex items-center gap-2 shrink-0">
                        <img 
                            src="/logo-fincore.png" 
                            alt="CFAC Icon" 
                            className="h-4 sm:h-5 object-contain opacity-80" 
                            onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = 'https://cfac.in/logo.png';
                            }} 
                        />
                        <span className="font-extrabold text-xs sm:text-sm tracking-tight leading-tight flex items-center">
                            <span className="text-slate-600">CFAC</span>
                            &nbsp;
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-emerald-600">
                                FinCore
                            </span>
                        </span>
                    </div>
                    <div className="hidden sm:block h-4 w-px bg-slate-300"></div>
                    <p className="text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-widest font-bold">
                        System Generated Statement
                    </p>
                </div>
                <div className="flex items-center gap-2 opacity-70">
                    <div className="text-[9px] sm:text-[10px] text-slate-500 uppercase tracking-widest font-bold text-center">
                        Generated: {new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}
                    </div>
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></div>
                </div>
            </div>

        </div>
    );
}