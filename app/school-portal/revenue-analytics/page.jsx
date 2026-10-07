"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { 
    MdTrendingUp, MdAccountBalanceWallet, MdChevronLeft, MdChevronRight,
    MdWarningAmber, MdCalculate, MdArrowBack, MdDomain, MdMoneyOff, MdPeople,
    MdAccessTime, MdReceiptLong
} from 'react-icons/md';
import { 
    PieChart, Pie, Cell, ComposedChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer 
} from 'recharts';

const API_BASE_URL = 'https://cfac.in';

export default function RevenueIntelligence() {
    const [currentUser, setCurrentUser] = useState(null);
    const [isChiefAdmin, setIsChiefAdmin] = useState(false);
    
    const [schoolsList, setSchoolsList] = useState([]);
    const [selectedSchoolCode, setSelectedSchoolCode] = useState('');
    
    const [invoices, setInvoices] = useState([]);
    const [students, setStudents] = useState([]);
    const [activeStudentCount, setActiveStudentCount] = useState(0);
    const [extractedBaseFee, setExtractedBaseFee] = useState(0);
    const [manualBaseFee, setManualBaseFee] = useState(''); 
    
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [projectionMode, setProjectionMode] = useState('YTD'); 
    const [chartView, setChartView] = useState('CashFlow'); 
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initializeDashboard = async () => {
            const adminStr = localStorage.getItem('cfac_school_admin');
            const userStr = localStorage.getItem('user'); 
            
            let isSuper = false;
            if (userStr) {
                try {
                    const userObj = JSON.parse(userStr);
                    if (userObj.role === 'Super Admin' || userObj.role === 'Admin' || userObj.id === 1) {
                        isSuper = true;
                        setIsChiefAdmin(true);
                    }
                } catch(e){}
            }

            if (!adminStr && !isSuper) {
                window.location.href = '/school-portal/login';
                return;
            }

            const parsedSchool = adminStr ? JSON.parse(adminStr) : null;
            setCurrentUser(parsedSchool);

            try {
                if (isSuper) {
                    const schoolRes = await fetch(`${API_BASE_URL}/api/schools`);
                    if (schoolRes.ok) {
                        const schoolsData = await schoolRes.json();
                        setSchoolsList(schoolsData);
                        if (schoolsData.length > 0) setSelectedSchoolCode(schoolsData[0].code);
                    }
                } else {
                    setSelectedSchoolCode(parsedSchool.code);
                    setSchoolsList([parsedSchool]); 
                }
            } catch (err) {
                console.error("Initialization error:", err);
            }
        };
        initializeDashboard();
    }, []);

    useEffect(() => {
        if (!selectedSchoolCode) return;

        const fetchSchoolData = async () => {
            setLoading(true);
            try {
                const invRes = await fetch(`${API_BASE_URL}/api/invoices/school/${selectedSchoolCode}`);
                if (invRes.ok) setInvoices(await invRes.json());

                const statsRes = await fetch(`${API_BASE_URL}/api/school/${selectedSchoolCode}/stats`);
                if (statsRes.ok) {
                    const statsData = await statsRes.json();
                    setActiveStudentCount(statsData.activeStudents || 0);
                }
                
                const stuRes = await fetch(`${API_BASE_URL}/api/students`);
                if (stuRes.ok) {
                    const allStudents = await stuRes.json();
                    setStudents(allStudents.filter(s => s.school_code === selectedSchoolCode));
                }

                const feeRes = await fetch(`${API_BASE_URL}/api/fee-structures`);
                if (feeRes.ok) {
                    const allFees = await feeRes.json();
                    const schoolFees = allFees.filter(f => f.school_code === selectedSchoolCode);
                    
                    const recurringFees = schoolFees.filter(f => 
                        !f.fee_category.toLowerCase().includes('admission') && 
                        !f.fee_category.toLowerCase().includes('annual') && 
                        !f.fee_category.toLowerCase().includes('exam') && 
                        !f.fee_category.toLowerCase().includes('registration')
                    );
                    
                    let targetFees = recurringFees.length > 0 ? recurringFees : schoolFees;
                    let modeFee = 350;
                    if (targetFees.length > 0) {
                        const feeCounts = {};
                        let maxCount = 0;
                        targetFees.forEach(f => {
                            const amt = parseFloat(f.amount);
                            if (amt > 0) {
                                feeCounts[amt] = (feeCounts[amt] || 0) + 1;
                                if (feeCounts[amt] > maxCount) {
                                    maxCount = feeCounts[amt];
                                    modeFee = amt;
                                }
                            }
                        });
                    }
                    setExtractedBaseFee(modeFee);
                    setManualBaseFee(''); 
                }
            } catch (err) {
                console.error("Failed to load school analytical data", err);
            } finally {
                setLoading(false);
            }
        };

        fetchSchoolData();
    }, [selectedSchoolCode]);

    const activeBaseFee = manualBaseFee !== '' ? parseFloat(manualBaseFee) : extractedBaseFee;

    const globalMetrics = useMemo(() => {
        let totalBilled = 0;        
        let totalRealized = 0;      
        let totalConcessions = 0;   
        let badDebt = 0;            
        let recoverableDues = 0;    
        
        let totalLateFines = 0;
        let realizedLateFines = 0;
        let pendingLateFines = 0;

        const dropoutsList = [];
        const concessionsList = [];
        const penaltiesList = [];
        
        const monthlyTrendMap = {}; 
        const cashFlowMap = {};     
        
        const currentYear = new Date().getFullYear();
        const currentMonthIndex = new Date().getMonth(); 
        
        let totalLateJoinerMonths = 0;
        let lateJoinerCount = 0;

        const maxMonth = projectionMode === 'YTD' ? currentMonthIndex : 11;
        const monthsPassed = Math.max(1, currentMonthIndex + 1);

        for(let i=0; i<=maxMonth; i++) {
             const mKey = `${currentYear}-${String(i+1).padStart(2, '0')}`;
             const mLabel = new Date(currentYear, i, 1).toLocaleString('default', { month: 'short' });
             cashFlowMap[mKey] = { sortKey: mKey, name: mLabel, Online: 0, Cash: 0, Total: 0 };
             monthlyTrendMap[mKey] = { sortKey: mKey, name: mLabel, Realized: 0, Pending: 0, Lost: 0, CollectionRate: 0 };
        }

        students.forEach(s => {
            if (s.enrollment_status === 'Active') {
                const stuInvoices = invoices.filter(i => i.student_id === s.id);
                const thisYearMonths = stuInvoices
                    .map(i => i.due_date || i.created_at ? new Date(i.due_date || i.created_at) : null)
                    .filter(d => d && d.getFullYear() === currentYear)
                    .map(d => d.getMonth());
                
                if (thisYearMonths.length > 0) {
                    const earliestMonth = Math.min(...thisYearMonths);
                    if (projectionMode === 'YTD' && earliestMonth > currentMonthIndex) return;

                    if (earliestMonth > 0) { 
                        lateJoinerCount++;
                        totalLateJoinerMonths += earliestMonth;
                    }
                }
            }
        });
        
        const unbilledOpportunityLoss = totalLateJoinerMonths * activeBaseFee;

        invoices.forEach(inv => {
            if (!inv) return;

            const paidAmt = parseFloat(inv.amount) || 0;
            const origAmt = parseFloat(inv.original_amount) || paidAmt;
            const isSuspended = ['Disabled', 'Dropped', 'Graduated'].includes(inv.enrollment_status);
            const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;

            let penaltyAmount = 0;
            if (isLateFeeApplied) {
                const unit = parseFloat(inv.late_fee_amount) || 0;
                const cycles = parseInt(inv.penalty_count) || 1;
                penaltyAmount = unit > 0 ? (unit * cycles) : Math.max(0, paidAmt - origAmt);
            }

            const baseAfterConcession = paidAmt - penaltyAmount;
            const discount = Math.max(0, origAmt - baseAfterConcession);

            if (inv.status === 'Paid' && inv.paid_on) {
                const pd = new Date(inv.paid_on);
                if (pd.getFullYear() === currentYear) {
                    const pdMonthKey = `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}`;
                    
                    if (!cashFlowMap[pdMonthKey]) {
                        const mLabel = pd.toLocaleString('default', { month: 'short' });
                        cashFlowMap[pdMonthKey] = { sortKey: pdMonthKey, name: mLabel, Online: 0, Cash: 0, Total: 0 };
                    }
                    
                    const transactionText = (inv.transaction_id || '').toLowerCase();
                    const methodText = (inv.payment_method || '').toLowerCase();
                    
                    let isDigital = false;
                    if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_') || methodText === 'upi' || transactionText.includes('premium qr')) {
                        isDigital = true;
                    }
                    const isWaived = transactionText === 'waived-academic' || methodText === 'waived-academic';

                    if (!isWaived) {
                        if (isDigital) cashFlowMap[pdMonthKey].Online += paidAmt;
                        else cashFlowMap[pdMonthKey].Cash += paidAmt;
                        cashFlowMap[pdMonthKey].Total += paidAmt;
                    }
                }
            }

            const dateStr = inv.due_date || inv.created_at;
            if (!dateStr) return;
            const d = new Date(dateStr);

            if (d.getFullYear() === currentYear) {
                if (projectionMode === 'YTD' && d.getMonth() > currentMonthIndex) return; 
                
                totalBilled += origAmt;
                totalConcessions += discount;
                
                if (isLateFeeApplied && penaltyAmount > 0) {
                    totalLateFines += penaltyAmount;
                    if (inv.status === 'Paid') realizedLateFines += penaltyAmount;
                    else pendingLateFines += penaltyAmount;

                    penaltiesList.push({
                        name: inv.student_name, reg: inv.registration_no, course: inv.course_name,
                        fee_category: inv.fee_category, penalty: penaltyAmount,
                        penalty_count: inv.penalty_count || 1, late_fee_type: inv.late_fee_type || 'Flat', status: inv.status
                    });
                }

                if (discount > 0 && inv.status === 'Paid') {
                    concessionsList.push({ name: inv.student_name, reg: inv.registration_no, course: inv.course_name, discount, remark: inv.concession_remarks || 'Manual Discount' });
                }

                if (inv.status === 'Paid') {
                    totalRealized += paidAmt;
                } else {
                    if (isSuspended) {
                        badDebt += paidAmt;
                        dropoutsList.push({ name: inv.student_name, reg: inv.registration_no, phone: inv.contact_phone, amount: paidAmt });
                    } else {
                        recoverableDues += paidAmt;
                    }
                }

                const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                if (!monthlyTrendMap[monthKey]) {
                    const monthLabel = d.toLocaleString('default', { month: 'short' });
                    monthlyTrendMap[monthKey] = { sortKey: monthKey, name: monthLabel, Realized: 0, Pending: 0, Lost: 0 };
                }
                
                if (inv.status === 'Paid') monthlyTrendMap[monthKey].Realized += paidAmt;
                else if (isSuspended) monthlyTrendMap[monthKey].Lost += paidAmt;
                else monthlyTrendMap[monthKey].Pending += paidAmt;
            }
        });

        Object.values(monthlyTrendMap).forEach(monthData => {
            const total = monthData.Realized + monthData.Pending + monthData.Lost;
            monthData.CollectionRate = total > 0 ? Number(((monthData.Realized / total) * 100).toFixed(1)) : 0;
        });

        const trendData = Object.values(monthlyTrendMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
        const cashFlowData = Object.values(cashFlowMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
        
        const groupedDropouts = Object.values(dropoutsList.reduce((acc, curr) => {
            if (!acc[curr.reg]) acc[curr.reg] = { name: curr.name, reg: curr.reg, phone: curr.phone, totalLoss: 0, items: 0 };
            acc[curr.reg].totalLoss += curr.amount;
            acc[curr.reg].items += 1;
            return acc;
        }, {})).sort((a, b) => b.totalLoss - a.totalLoss);

        const uniqueConcessionStudents = new Set(concessionsList.map(c => c.reg)).size;
        const totalShortfall = Math.max(0, (totalBilled + totalLateFines) - totalRealized - totalConcessions);
        const yieldPercent = totalBilled > 0 ? ((totalRealized / (totalBilled - totalConcessions)) * 100).toFixed(1) : 0;

        const avgMonthlyRealized = Math.round(totalRealized / monthsPassed);
        const effectiveHeadcount = activeBaseFee > 0 ? Math.round(avgMonthlyRealized / activeBaseFee) : 0;

        const pieData = [
            { name: 'Tuition Realized', value: Math.max(0, totalRealized - realizedLateFines), color: '#10b981' },
            { name: 'Late Fines Realized', value: realizedLateFines, color: '#06b6d4' },
            { name: 'Recoverable Dues', value: recoverableDues, color: '#f59e0b' },
            { name: 'Bad Debt (Dropouts)', value: badDebt, color: '#ef4444' },
            { name: 'Scholarships/Concessions', value: totalConcessions, color: '#8b5cf6' }
        ].filter(d => d.value > 0);

        return {
            totalBilled, totalRealized, totalConcessions, badDebt, recoverableDues, totalShortfall,
            totalLateFines, realizedLateFines, pendingLateFines, penaltiesList,
            lateJoinerCount, totalLateJoinerMonths, unbilledOpportunityLoss,
            uniqueConcessionStudents, yieldPercent, trendData, cashFlowData, groupedDropouts, concessionsList, pieData,
            avgMonthlyRealized, effectiveHeadcount, monthsPassed
        };
    }, [invoices, students, activeBaseFee, projectionMode]);

    const monthlyMetrics = useMemo(() => {
        const targetMonth = selectedDate.getMonth();
        const targetYear = selectedDate.getFullYear();
        const displayMonthName = selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' });

        const cmBilledCount = new Set();
        const cmPaidCount = new Set();
        let cmExpectedAmt = 0;
        let cmReceivedAmt = 0;
        let cmPendingAmt = 0;
        let cmLostAmt = 0;
        let cmLateFinesAmt = 0;

        invoices.forEach(inv => {
            if (!inv) return;
            const dateStr = inv.due_date || inv.created_at;
            if (!dateStr) return;

            const d = new Date(dateStr);

            if (d.getMonth() === targetMonth && d.getFullYear() === targetYear) {
                const isSuspended = ['Disabled', 'Dropped', 'Graduated'].includes(inv.enrollment_status);
                const paidAmt = parseFloat(inv.amount) || 0; 
                const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;

                if (isLateFeeApplied) {
                    const unit = parseFloat(inv.late_fee_amount) || 0;
                    const cycles = parseInt(inv.penalty_count) || 1;
                    cmLateFinesAmt += unit > 0 ? (unit * cycles) : 0;
                }

                cmBilledCount.add(inv.student_id);
                cmExpectedAmt += paidAmt; 
                
                if (inv.status === 'Paid') {
                    cmPaidCount.add(inv.student_id);
                    cmReceivedAmt += paidAmt;
                } else if (isSuspended) {
                    cmLostAmt += paidAmt;
                } else {
                    cmPendingAmt += paidAmt;
                }
            }
        });

        return {
            displayMonthName, cmBilledCount: cmBilledCount.size, cmPaidCount: cmPaidCount.size,
            cmExpectedAmt, cmReceivedAmt, cmPendingAmt, cmLostAmt, cmLateFinesAmt
        };
    }, [invoices, selectedDate]);

    const handlePrevMonth = () => setSelectedDate(prev => { const d = new Date(prev); d.setMonth(d.getMonth() - 1); return d; });
    const handleNextMonth = () => setSelectedDate(prev => { const d = new Date(prev); d.setMonth(d.getMonth() + 1); return d; });

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white p-3 border border-slate-200 rounded-lg shadow-xl min-w-[150px]">
                    <p className="font-bold text-slate-800 text-xs uppercase mb-2 border-b border-slate-100 pb-1">{label}</p>
                    {payload.map((entry, index) => {
                        const isPercent = entry.dataKey === 'CollectionRate';
                        return (
                            <div key={index} className="flex justify-between items-center gap-4 mb-1">
                                <span className="text-[10px] font-bold" style={{ color: entry.color }}>{entry.name}</span>
                                <span className="text-xs font-black text-slate-900">
                                    {isPercent ? `${entry.value}%` : `₹${entry.value.toLocaleString('en-IN')}`}
                                </span>
                            </div>
                        );
                    })}
                </div>
            );
        }
        return null;
    };

    if (loading && schoolsList.length === 0) {
        return (
            <div className="h-full w-full flex flex-col items-center justify-center bg-[#f8fafc]">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                <p className="text-indigo-700 font-bold uppercase tracking-widest text-xs">Compiling Revenue Data...</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full w-full relative bg-[#f8fafc] text-slate-800" style={{ fontFamily: "'Inter', sans-serif" }}>
            <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');`}} />

            <div className="px-4 pt-4 pb-2 shrink-0 z-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-3">
                <div className="flex items-center gap-2">
                    <button onClick={() => window.location.href = '/school-portal/fee-analytics'} className="text-slate-400 hover:text-indigo-600 transition-colors mb-1">
                        <MdArrowBack className="text-xl"/>
                    </button>
                    <div>
                        <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none">Revenue Intelligence</h1>
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1">Financial Yield, Late Penalties & Leakage</p>
                    </div>
                </div>
                
                <div className="flex items-center gap-3 w-full md:w-auto">
                    {isChiefAdmin && (
                        <div className="relative w-full md:w-64">
                            <MdDomain className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base"/>
                            <select 
                                value={selectedSchoolCode}
                                onChange={(e) => setSelectedSchoolCode(e.target.value)}
                                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-md text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 cursor-pointer shadow-sm appearance-none"
                            >
                                <option value="" disabled>Select Institution...</option>
                                {schoolsList.map(s => (
                                    <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="bg-white border border-slate-200 px-4 py-2 rounded-xl text-right shrink-0 shadow-sm">
                        <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest mb-0.5">Yield Score</p>
                        <p className="text-xl font-black text-indigo-700 leading-none">{globalMetrics.yieldPercent}%</p>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar relative bg-[#f8fafc] p-3 md:p-4">
                {loading && (
                    <div className="absolute inset-0 bg-white/60 backdrop-blur-sm z-50 flex items-center justify-center">
                        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                    </div>
                )}
                
                <div className="w-full flex flex-col gap-4">

                    <div className="flex flex-col sm:flex-row justify-between items-center mb-2 pt-2">
                        <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest hidden sm:block">Financial Overview</h2>
                        <div className="flex bg-slate-200/50 p-1.5 rounded-xl border border-slate-200 shadow-inner w-full sm:w-auto">
                            <button onClick={() => setProjectionMode('YTD')} className={`flex-1 sm:flex-none px-5 py-2 rounded-lg text-[10px] font-black uppercase transition-all duration-200 ${projectionMode === 'YTD' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>Up to Present</button>
                            <button onClick={() => setProjectionMode('FullYear')} className={`flex-1 sm:flex-none px-5 py-2 rounded-lg text-[10px] font-black uppercase transition-all duration-200 ${projectionMode === 'FullYear' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>Full Year Projection</button>
                        </div>
                    </div>

                    {/* REFINED KPI ROW (NO TITLE WRAPPING) */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-b-4 border-b-emerald-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5"><MdAccountBalanceWallet className="text-emerald-500 text-sm"/> Realized Revenue</p>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1.5">₹{globalMetrics.totalRealized.toLocaleString('en-IN')}</h3>
                                <p className="text-[10px] font-bold text-slate-400">Total Collected</p>
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-b-4 border-b-amber-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5"><MdTrendingUp className="text-amber-500 text-sm"/> Recoverable Dues</p>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1.5">₹{globalMetrics.recoverableDues.toLocaleString('en-IN')}</h3>
                                <p className="text-[10px] font-bold text-slate-400">Active Pending</p>
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-b-4 border-b-cyan-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5"><MdAccessTime className="text-cyan-500 text-sm"/> Late Penalties</p>
                            <div>
                                <div className="flex items-center gap-2 mb-1.5">
                                    <h3 className="text-2xl font-black text-cyan-600 tracking-tight leading-none">₹{globalMetrics.totalLateFines.toLocaleString('en-IN')}</h3>
                                    <span className="text-[9px] bg-cyan-50 text-cyan-700 border border-cyan-200 px-1.5 py-0.5 rounded font-black">{globalMetrics.penaltiesList.length} Invs</span>
                                </div>
                                <p className="text-[9px] font-bold text-slate-400">₹{globalMetrics.realizedLateFines.toLocaleString('en-IN')} Paid • ₹{globalMetrics.pendingLateFines.toLocaleString('en-IN')} Due</p>
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-b-4 border-b-red-500 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5"><MdWarningAmber className="text-red-500 text-sm"/> Bad Debt (Lost)</p>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1.5">₹{globalMetrics.badDebt.toLocaleString('en-IN')}</h3>
                                <p className="text-[10px] font-bold text-slate-400">From Dropouts</p>
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-slate-200 border-b-4 border-b-slate-800 shadow-sm flex flex-col justify-between hover:shadow-md transition-all col-span-2 sm:col-span-1">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5"><MdMoneyOff className="text-slate-800 text-sm"/> Total Shortfall</p>
                            <div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1.5">₹{globalMetrics.totalShortfall.toLocaleString('en-IN')}</h3>
                                <p className="text-[10px] font-bold text-slate-400">Total Unrealized</p>
                            </div>
                        </div>
                    </div>

                    {/* HORIZONTAL STRIP: EFFECTIVE HEADCOUNT */}
                    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 md:p-6 flex flex-col md:flex-row items-center justify-between gap-6 hover:shadow-md transition-all">
                        <div className="flex items-start gap-4 w-full md:w-auto">
                            <div className="bg-indigo-50 p-3 rounded-2xl border border-indigo-100 text-indigo-600 shrink-0">
                                <MdPeople className="text-2xl"/>
                            </div>
                            <div>
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">Effective Paying Headcount</h3>
                                <p className="text-xs font-medium text-slate-500 mt-1 max-w-2xl leading-relaxed">
                                    Based on <strong>{globalMetrics.monthsPassed} months</strong> of data, out of {activeStudentCount} active students, only <strong>{globalMetrics.effectiveHeadcount}</strong> are performing as full-fee payers due to concessions, late joins, and defaults.
                                </p>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-4 shrink-0 w-full md:w-auto">
                            <div className="flex-1 md:flex-none bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-center">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Avg. Monthly Realized</p>
                                <p className="text-xl font-black text-emerald-600">₹{globalMetrics.avgMonthlyRealized.toLocaleString('en-IN')}</p>
                            </div>
                            <div className="flex-1 md:flex-none bg-slate-50 border border-slate-100 px-5 py-4 rounded-2xl text-center">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Effective Ratio</p>
                                <p className="text-xl font-black text-slate-800 leading-none">
                                    {globalMetrics.effectiveHeadcount} <span className="text-sm text-slate-400">/ {activeStudentCount}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* 2-COLUMN MIDDLE ROW: BREAKDOWN & RECONCILIATION */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        
                        {/* Left: Strict Current Month Breakdown */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 flex flex-col justify-between">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
                                <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-100 rounded-xl p-1.5">
                                    <button onClick={handlePrevMonth} className="p-1 hover:bg-white rounded-lg text-indigo-600 transition-colors shadow-sm"><MdChevronLeft className="text-lg" /></button>
                                    <h3 className="text-xs font-black text-indigo-700 uppercase tracking-widest px-3 min-w-[120px] text-center">
                                        {monthlyMetrics.displayMonthName}
                                    </h3>
                                    <button onClick={handleNextMonth} className="p-1 hover:bg-white rounded-lg text-indigo-600 transition-colors shadow-sm"><MdChevronRight className="text-lg" /></button>
                                </div>
                                <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-3 py-1.5 rounded-lg border border-slate-200">Active Roster: {activeStudentCount}</span>
                            </div>
                            
                            <div className="space-y-3 flex-1">
                                <div className="flex justify-between items-center p-4 bg-slate-50 border border-slate-100 rounded-2xl">
                                    <div>
                                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Total Invoiced</p>
                                        <p className="text-xs font-semibold text-slate-600">{monthlyMetrics.cmBilledCount} Students</p>
                                    </div>
                                    <p className="text-xl font-black text-slate-800">₹{monthlyMetrics.cmExpectedAmt.toLocaleString('en-IN')}</p>
                                </div>
                                
                                <div className="flex justify-between items-center p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                                    <div>
                                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Total Received</p>
                                        <p className="text-xs font-semibold text-emerald-700">{monthlyMetrics.cmPaidCount} Students Paid</p>
                                    </div>
                                    <p className="text-xl font-black text-emerald-700">₹{monthlyMetrics.cmReceivedAmt.toLocaleString('en-IN')}</p>
                                </div>

                                <div className="flex justify-between items-center p-4 bg-amber-50 border border-amber-100 rounded-2xl">
                                    <div>
                                        <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest">Recoverable Dues</p>
                                        <p className="text-xs font-semibold text-amber-700">Active Pending</p>
                                    </div>
                                    <p className="text-xl font-black text-amber-700">₹{monthlyMetrics.cmPendingAmt.toLocaleString('en-IN')}</p>
                                </div>

                                {monthlyMetrics.cmLateFinesAmt > 0 && (
                                    <div className="flex justify-between items-center p-4 bg-cyan-50 border border-cyan-100 rounded-2xl">
                                        <div>
                                            <p className="text-[10px] font-bold text-cyan-600 uppercase tracking-widest">Late Penalties Included</p>
                                            <p className="text-xs font-semibold text-cyan-700">Accrued In Month</p>
                                        </div>
                                        <p className="text-xl font-black text-cyan-700">₹{monthlyMetrics.cmLateFinesAmt.toLocaleString('en-IN')}</p>
                                    </div>
                                )}

                                {monthlyMetrics.cmLostAmt > 0 && (
                                    <div className="flex justify-between items-center p-4 bg-red-50 border border-red-100 rounded-2xl">
                                        <div>
                                            <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Bad Debt</p>
                                            <p className="text-xs font-semibold text-red-700">Lost to Dropouts</p>
                                        </div>
                                        <p className="text-xl font-black text-red-700">₹{monthlyMetrics.cmLostAmt.toLocaleString('en-IN')}</p>
                                    </div>
                                )}
                            </div>
                            
                            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Derived Base Fee</p>
                                <div className="flex items-center gap-2">
                                    <input 
                                        type="number" 
                                        value={manualBaseFee !== '' ? manualBaseFee : extractedBaseFee}
                                        onChange={e => setManualBaseFee(e.target.value)}
                                        placeholder={extractedBaseFee}
                                        className="w-24 font-black text-sm px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 shadow-sm transition-all"
                                    />
                                    <span className="text-[10px] font-bold text-slate-500">/ month</span>
                                </div>
                            </div>
                        </div>

                        {/* Right: Comprehensive Reconciliation */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 md:p-6 flex flex-col justify-between">
                            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-6 flex items-center gap-2">
                                <MdCalculate className="text-lg"/> Comprehensive Reconciliation
                            </h3>
                            
                            <div className="flex-1 flex flex-col justify-center space-y-5">
                                <div className="text-center mb-2">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Total Expected ({projectionMode === 'YTD' ? 'Up to Present' : 'Full Year'})</p>
                                    <p className="text-4xl font-black text-slate-800 tracking-tight">₹{globalMetrics.totalBilled.toLocaleString('en-IN')}</p>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 text-center flex flex-col justify-center">
                                        <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-1.5">Actually Received</p>
                                        <p className="text-2xl font-black text-emerald-700 tracking-tight">₹{globalMetrics.totalRealized.toLocaleString('en-IN')}</p>
                                    </div>
                                    <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100 text-center flex flex-col justify-center relative overflow-hidden">
                                        <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest mb-1.5">Total Shortfall</p>
                                        <p className="text-2xl font-black text-rose-700 tracking-tight">₹{globalMetrics.totalShortfall.toLocaleString('en-IN')}</p>
                                        <div className="absolute top-0 left-0 w-1.5 h-full bg-rose-500"></div>
                                    </div>
                                </div>

                                <div className="bg-cyan-50 p-4 rounded-xl border border-cyan-100 flex items-center justify-between">
                                    <div>
                                        <p className="text-[10px] font-black text-cyan-800 uppercase tracking-wider">Late Penalty Impact</p>
                                        <p className="text-xs font-bold text-cyan-900 mt-1">₹{globalMetrics.totalLateFines.toLocaleString('en-IN')} accrued across {globalMetrics.penaltiesList.length} fees</p>
                                    </div>
                                    <span className="text-xs font-black text-cyan-700 bg-white border border-cyan-200 px-2 py-1 rounded-lg">
                                        + {globalMetrics.totalBilled > 0 ? ((globalMetrics.totalLateFines / globalMetrics.totalBilled) * 100).toFixed(1) : 0}% Levied
                                    </span>
                                </div>

                                <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 mt-2">
                                    <p className="text-[11px] font-semibold text-amber-900 leading-relaxed">
                                        <strong>Unbilled Opportunity (Late Joins):</strong> {globalMetrics.lateJoinerCount} active students joined mid-year, 
                                        causing a cumulative loss of <strong>{globalMetrics.totalLateJoinerMonths}</strong> unbilled months. 
                                        The institution missed exactly <strong>₹{globalMetrics.unbilledOpportunityLoss.toLocaleString('en-IN')}</strong> in revenue before they enrolled.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* CHARTS ROW */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-1 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col">
                            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Revenue Composition</h3>
                            <div className="flex-1 min-h-[250px]">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={globalMetrics.pieData}
                                            cx="50%" cy="50%"
                                            innerRadius={70} outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                            stroke="none"
                                        >
                                            {globalMetrics.pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <RechartsTooltip content={<CustomTooltip />} />
                                        <Legend 
                                            verticalAlign="bottom" 
                                            height={36} 
                                            iconType="circle" 
                                            wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', color: '#475569' }} 
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* TOGGLEABLE DYNAMIC CHART */}
                        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-sm h-[350px] flex flex-col">
                            <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-3">
                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">
                                    {chartView === 'CashFlow' ? 'Actual Cash Flow (By Payment Date)' : 'Billing Ledger Trend (By Due Date)'}
                                </h3>
                                <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shadow-inner">
                                    <button 
                                        onClick={() => setChartView('CashFlow')} 
                                        className={`px-4 py-1.5 rounded text-[9px] font-bold uppercase transition-all ${chartView === 'CashFlow' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>
                                        Cash Flow
                                    </button>
                                    <button 
                                        onClick={() => setChartView('RevenueTrend')} 
                                        className={`px-4 py-1.5 rounded text-[9px] font-bold uppercase transition-all ${chartView === 'RevenueTrend' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}>
                                        Detailed Ledger
                                    </button>
                                </div>
                            </div>

                            <div className="flex-1 min-h-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    {chartView === 'CashFlow' ? (
                                        <BarChart data={globalMetrics.cashFlowData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fontSize: 9, fill: '#64748b', fontWeight: 'bold' }} axisLine={false} tickLine={false} tickFormatter={val => `₹${val/1000}k`} />
                                            
                                            <RechartsTooltip cursor={{ fill: '#f8fafc' }} content={<CustomTooltip />} />
                                            <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                                            
                                            <Bar dataKey="Online" name="Online Payments" stackId="a" fill="#3b82f6" />
                                            <Bar dataKey="Cash" name="Offline (Cash)" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    ) : (
                                        <ComposedChart data={globalMetrics.trendData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
                                            <YAxis yAxisId="left" tick={{ fontSize: 9, fill: '#64748b', fontWeight: 'bold' }} axisLine={false} tickLine={false} tickFormatter={val => `₹${val/1000}k`} />
                                            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: '#3b82f6', fontWeight: 'bold' }} axisLine={false} tickLine={false} tickFormatter={val => `${val}%`} />
                                            
                                            <RechartsTooltip cursor={{ fill: '#f8fafc' }} content={<CustomTooltip />} />
                                            <Legend wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                                            
                                            <Bar yAxisId="left" dataKey="Realized" name="Realized" stackId="a" fill="#10b981" />
                                            <Bar yAxisId="left" dataKey="Pending" name="Pending" stackId="a" fill="#f59e0b" />
                                            <Bar yAxisId="left" dataKey="Lost" name="Lost (Bad Debt)" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                                            
                                            <Line yAxisId="right" type="monotone" dataKey="CollectionRate" name="Collection Rate (%)" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                                        </ComposedChart>
                                    )}
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>

                    {/* BREAKDOWN TABLES (NOW 3-COLUMN WITH LATE PENALTIES TABLE) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden h-[450px]">
                            <div className="p-4 md:p-5 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5"><MdMoneyOff className="text-purple-500 text-base"/> Concessions</h3>
                                <span className="bg-purple-100 text-purple-700 text-[9px] font-bold px-2.5 py-1 rounded-lg border border-purple-200">{globalMetrics.uniqueConcessionStudents} Students</span>
                            </div>
                            <div className="overflow-y-auto custom-scrollbar p-0 flex-1">
                                <table className="w-full text-left border-collapse table-fixed">
                                    <thead className="bg-white sticky top-0 shadow-sm z-10">
                                        <tr>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b w-[45%]">Student</th>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b w-[30%] hidden sm:table-cell">Remark</th>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b text-right w-[25%]">Discount</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {globalMetrics.concessionsList.length === 0 ? (
                                            <tr><td colSpan="3" className="p-8 text-center text-slate-400 font-medium text-xs">No concessions recorded.</td></tr>
                                        ) : (
                                            globalMetrics.concessionsList.map((conc, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50">
                                                    <td className="p-3 overflow-hidden">
                                                        <p className="text-[11px] font-bold text-slate-800 truncate" title={conc.name}>{conc.name}</p>
                                                        <p className="text-[9px] font-mono text-slate-500 mt-0.5 truncate">{conc.reg}</p>
                                                    </td>
                                                    <td className="p-3 text-[9px] font-semibold text-slate-500 hidden sm:table-cell truncate" title={conc.remark}>{conc.remark}</td>
                                                    <td className="p-3 text-right text-xs font-black text-purple-600 truncate">-₹{conc.discount.toLocaleString('en-IN')}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden h-[450px]">
                            <div className="p-4 md:p-5 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5"><MdAccessTime className="text-cyan-500 text-base"/> Late Fines</h3>
                                <span className="bg-cyan-100 text-cyan-700 text-[10px] font-black px-2.5 py-1 rounded-lg border border-cyan-200">₹{globalMetrics.totalLateFines.toLocaleString('en-IN')} Total</span>
                            </div>
                            <div className="overflow-y-auto custom-scrollbar p-0 flex-1">
                                <table className="w-full text-left border-collapse table-fixed">
                                    <thead className="bg-white sticky top-0 shadow-sm z-10">
                                        <tr>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b w-[45%]">Student</th>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b w-[35%]">Fee / Mode</th>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b text-right w-[20%]">Penalty</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {globalMetrics.penaltiesList.length === 0 ? (
                                            <tr><td colSpan="3" className="p-8 text-center text-slate-400 font-medium text-xs">No late penalties levied.</td></tr>
                                        ) : (
                                            globalMetrics.penaltiesList.map((pen, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50">
                                                    <td className="p-3 overflow-hidden">
                                                        <p className="text-[11px] font-bold text-slate-800 truncate" title={pen.name}>{pen.name}</p>
                                                        <p className="text-[9px] font-mono text-slate-500 mt-0.5 truncate" title={pen.reg}>{pen.reg}</p>
                                                    </td>
                                                    <td className="p-3 overflow-hidden">
                                                        <p className="text-[10px] font-bold text-slate-700 truncate" title={pen.fee_category}>{pen.fee_category}</p>
                                                        <span className="text-[8px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded uppercase font-semibold mt-0.5 inline-block truncate max-w-full">
                                                            {pen.late_fee_type} ({pen.penalty_count}x)
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right overflow-hidden">
                                                        <p className="text-xs font-black text-red-600 truncate">+₹{pen.penalty.toLocaleString('en-IN')}</p>
                                                        <span className={`text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded mt-1 inline-block truncate max-w-full ${pen.status === 'Paid' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                                                            {pen.status}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden h-[450px] md:col-span-2 xl:col-span-1">
                            <div className="p-4 md:p-5 bg-slate-50 border-b border-slate-200 flex justify-between items-center shrink-0">
                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1.5"><MdWarningAmber className="text-red-500 text-base"/> Bad Debt</h3>
                                <span className="bg-red-100 text-red-700 text-[10px] font-black px-2.5 py-1 rounded-lg border border-red-200">{globalMetrics.groupedDropouts.length} Dropouts</span>
                            </div>
                            <div className="overflow-y-auto custom-scrollbar p-0 flex-1">
                                <table className="w-full text-left border-collapse table-fixed">
                                    <thead className="bg-white sticky top-0 shadow-sm z-10">
                                        <tr>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b w-[55%]">Student</th>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b text-center w-[20%]">Unpaid</th>
                                            <th className="p-3 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b text-right w-[25%]">Lost Value</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {globalMetrics.groupedDropouts.length === 0 ? (
                                            <tr><td colSpan="3" className="p-8 text-center text-slate-400 font-medium text-xs">No bad debt recorded.</td></tr>
                                        ) : (
                                            globalMetrics.groupedDropouts.map((dropout, idx) => (
                                                <tr key={idx} className="hover:bg-slate-50">
                                                    <td className="p-3 overflow-hidden">
                                                        <p className="text-[11px] font-bold text-slate-800 truncate" title={dropout.name}>{dropout.name}</p>
                                                        <p className="text-[9px] font-mono text-slate-500 mt-0.5 truncate" title={`${dropout.reg} • ${dropout.phone}`}>{dropout.reg} • {dropout.phone}</p>
                                                    </td>
                                                    <td className="p-3 text-center text-[11px] font-bold text-slate-600 truncate">{dropout.items}</td>
                                                    <td className="p-3 text-right text-xs font-black text-red-600 truncate">₹{dropout.totalLoss.toLocaleString('en-IN')}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}