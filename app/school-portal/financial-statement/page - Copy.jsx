"use client";

import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { exportSchoolLedgerToExcel } from "./excel-export";
import { 
  ArrowLeft, FileText, Loader2, Download, 
  FileSpreadsheet, Building2, ChevronDown, 
  ChevronRight, CornerDownRight, AlertCircle 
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
                // REDUCED height from 45 to 30 to prevent horizontal collision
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

            // --- 2. SUMMARY DASHBOARD (Fixed Layout & Hierarchy) ---
            doc.setDrawColor(226, 232, 240);
            doc.setFillColor(248, 250, 252);
            doc.roundedRect(40, 95, pageWidth - 80, 90, 6, 6, "FD");

            // Overline Label
            doc.setFontSize(7);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(148, 163, 184); 
            doc.text("REGISTERED LEDGER IDENTITY", 50, 112);

            // Primary Identity
            doc.setFontSize(12);
            doc.setTextColor(15, 23, 42); 
            doc.text(`${account_code} - ${school?.name}`, 50, 126);
            
            // Sub-category
            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");
            doc.setTextColor(100, 116, 139); 
            doc.text(`Sundry Debtors / ${fee_category}`, 50, 140);

            // Structural Divider Line inside the box
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(1);
            doc.line(40, 148, pageWidth - 40, 148);

            // Financial Metrics
            const metricsHeaderY = 162;
            const metricsValueY = 175;
            
            doc.setFontSize(7);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(100, 116, 139);
            
            doc.text("OPENING BALANCE", 50, metricsHeaderY);
            doc.text("TOTAL BILLED", 160, metricsHeaderY);
            doc.text("TOTAL PAID", 270, metricsHeaderY);
            doc.setTextColor(79, 70, 229);
            doc.text("OUTSTANDING BALANCE", 380, metricsHeaderY);

            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42);
            doc.text(`Rs. ${summary.opening_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 50, metricsValueY);
            doc.text(`Rs. ${summary.total_billed.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 160, metricsValueY);
            doc.text(`Rs. ${summary.total_paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`, 270, metricsValueY);
            
            doc.setTextColor(67, 56, 202); 
            const balanceStr = `Rs. ${summary.current_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} ${isCredit ? 'Cr' : 'Dr'}`;
            doc.text(balanceStr, 380, metricsValueY);

            // --- 3. DATA TABLE (PRO-FORMATTING) ---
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
                    
                    // Footer Logo
                    if (footerLogoImg) {
                        const targetHeight = 14;
                        const targetWidth = targetHeight * (footerLogoImg.width / footerLogoImg.height);
                        doc.addImage(footerLogoImg, 'PNG', 40, pageHeight - 34, targetWidth, targetHeight);
                        footerX += targetWidth + 8; // Move text to the right of the logo
                    }
                    
                    // FIXED: Reconstruct CFAC FinCore Text formatting
                    doc.setFontSize(9);
                    doc.setFont("helvetica", "bold");
                    doc.setTextColor(15, 23, 42); // slate-900
                    doc.text("CFAC", footerX, pageHeight - 24);
                    
                    footerX += doc.getTextWidth("CFAC") + 3;
                    
                    doc.setTextColor(37, 99, 235); // blue-600
                    doc.text("FinCore", footerX, pageHeight - 24);
                    
                    footerX += doc.getTextWidth("FinCore") + 8;
                    
                    doc.setFontSize(8);
                    doc.setFont("helvetica", "normal");
                    doc.setTextColor(148, 163, 184); // slate-400
                    doc.text("•  System Generated Statement", footerX, pageHeight - 24);
                    
                    // Timestamps and Pagination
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
            <div className="w-full h-full flex items-center justify-center bg-slate-50 font-sans">
                <div className="text-slate-500 font-medium flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    Loading official financial records...
                </div>
            </div>
        );
    }

    if (!ledgerData?.is_active) {
        return (
            <div className="w-full h-full bg-slate-50 font-sans flex flex-col p-6">
                <div className="bg-white rounded-xl p-8 border border-amber-200 shadow-sm text-center max-w-2xl mx-auto mt-10">
                    <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                    <h2 className="text-xl font-bold text-slate-900 mb-2">Ledger Not Activated</h2>
                    <p className="text-slate-600 mb-6">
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
    const isCredit = summary.current_status.includes('Cr') || summary.current_status.includes('Advance');

    return (
        <div className="w-full h-full bg-slate-50 flex flex-col font-sans space-y-4">
            
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden shrink-0">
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

            <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex-1 flex flex-col overflow-hidden animate-in fade-in duration-300">
                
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
        </div>
    );
}