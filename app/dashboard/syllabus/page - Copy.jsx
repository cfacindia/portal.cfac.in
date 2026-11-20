"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Document, Page, Text, View, StyleSheet, Image as PDFImage, Svg, Path, PDFDownloadLink, Font } from '@react-pdf/renderer';
import { 
    FaAdjust, FaAppleAlt, FaBook, FaBookOpen, FaBrain, FaCube, FaCut, 
    FaDraftingCompass, FaEye, FaFeatherAlt, FaFillDrip, FaFont, FaGraduationCap, 
    FaHands, FaHandsHelping, FaHeart, FaLandmark, FaLeaf, FaLightbulb, FaMountain, 
    FaPaintBrush, FaPalette, FaPaw, FaPencilAlt, FaPencilRuler, FaPenFancy, FaPenNib, 
    FaPortrait, FaRecycle, FaRedo, FaRoute, FaSearch, FaSearchPlus, FaShapes, 
    FaSprayCan, FaTheaterMasks, FaTint, FaTree, FaUser, FaUserCircle, FaUserPlus, 
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, FaImages, FaObjectGroup, FaUserFriends,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaFilePdf, FaTrash, FaPlus,
    FaChevronDown, FaChevronUp, FaBullseye, FaChartLine, FaClipboardCheck, FaPenSquare, FaMusic, FaMicrophone 
} from 'react-icons/fa';

// Utility to safely parse JSON
const safeParse = (data) => {
    if (!data) return null;
    if (typeof data === 'string') {
        try { return JSON.parse(data); } catch (e) { return null; }
    }
    return data;
};

// STANDARD CERTIFICATE THEMES
const appThemes = [
    { bg: "from-blue-600 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-50 text-blue-600 border-blue-100", pill: "bg-blue-600 text-white" },
    { bg: "from-emerald-500 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-50 text-emerald-600 border-emerald-100", pill: "bg-emerald-600 text-white" },
    { bg: "from-rose-500 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-50 text-rose-600 border-rose-100", pill: "bg-rose-600 text-white" },
    { bg: "from-amber-500 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-50 text-amber-600 border-amber-100", pill: "bg-amber-500 text-white" },
    { bg: "from-purple-600 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-50 text-purple-600 border-purple-100", pill: "bg-purple-600 text-white" }
];

// DYNAMIC PERFORMING ARTS THEMES
const performingArtsThemes = [
    {
        pillBg: "bg-indigo-100", pillText: "text-indigo-700",
        headerBg: "from-slate-900 via-indigo-950 to-slate-900",
        badgeBg: "bg-indigo-500/20", badgeText: "text-indigo-200", badgeBorder: "border-indigo-400/30",
        iconText: "text-indigo-600", iconBg: "bg-indigo-50", iconBorder: "border-indigo-100",
        examHeaderBg: "from-indigo-950 to-slate-900", examHeaderText: "text-indigo-300",
        markBg: "bg-indigo-50", markText: "text-indigo-700", markBorder: "border-indigo-200",
        hoverBorder: "hover:border-indigo-300"
    },
    {
        pillBg: "bg-emerald-100", pillText: "text-emerald-700",
        headerBg: "from-slate-900 via-teal-950 to-slate-900",
        badgeBg: "bg-teal-500/20", badgeText: "text-teal-200", badgeBorder: "border-teal-400/30",
        iconText: "text-emerald-600", iconBg: "bg-emerald-50", iconBorder: "border-emerald-100",
        examHeaderBg: "from-teal-950 to-slate-900", examHeaderText: "text-teal-300",
        markBg: "bg-emerald-50", markText: "text-emerald-700", markBorder: "border-emerald-200",
        hoverBorder: "hover:border-emerald-300"
    },
    {
        pillBg: "bg-rose-100", pillText: "text-rose-700",
        headerBg: "from-slate-900 via-rose-950 to-slate-900",
        badgeBg: "bg-rose-500/20", badgeText: "text-rose-200", badgeBorder: "border-rose-400/30",
        iconText: "text-rose-600", iconBg: "bg-rose-50", iconBorder: "border-rose-100",
        examHeaderBg: "from-rose-950 to-slate-900", examHeaderText: "text-rose-300",
        markBg: "bg-rose-50", markText: "text-rose-700", markBorder: "border-rose-200",
        hoverBorder: "hover:border-rose-300"
    },
    {
        pillBg: "bg-amber-100", pillText: "text-amber-700",
        headerBg: "from-slate-900 via-orange-950 to-slate-900",
        badgeBg: "bg-orange-500/20", badgeText: "text-orange-200", badgeBorder: "border-orange-400/30",
        iconText: "text-amber-600", iconBg: "bg-amber-50", iconBorder: "border-amber-100",
        examHeaderBg: "from-orange-950 to-slate-900", examHeaderText: "text-orange-300",
        markBg: "bg-amber-50", markText: "text-amber-700", markBorder: "border-amber-200",
        hoverBorder: "hover:border-amber-300"
    },
    {
        pillBg: "bg-fuchsia-100", pillText: "text-fuchsia-700",
        headerBg: "from-slate-900 via-fuchsia-950 to-slate-900",
        badgeBg: "bg-fuchsia-500/20", badgeText: "text-fuchsia-200", badgeBorder: "border-fuchsia-400/30",
        iconText: "text-fuchsia-600", iconBg: "bg-fuchsia-50", iconBorder: "border-fuchsia-100",
        examHeaderBg: "from-fuchsia-950 to-slate-900", examHeaderText: "text-fuchsia-300",
        markBg: "bg-fuchsia-50", markText: "text-fuchsia-700", markBorder: "border-fuchsia-200",
        hoverBorder: "hover:border-fuchsia-300"
    },
    {
        pillBg: "bg-cyan-100", pillText: "text-cyan-700",
        headerBg: "from-slate-900 via-cyan-950 to-slate-900",
        badgeBg: "bg-cyan-500/20", badgeText: "text-cyan-200", badgeBorder: "border-cyan-400/30",
        iconText: "text-cyan-600", iconBg: "bg-cyan-50", iconBorder: "border-cyan-100",
        examHeaderBg: "from-cyan-950 to-slate-900", examHeaderText: "text-cyan-300",
        markBg: "bg-cyan-50", markText: "text-cyan-700", markBorder: "border-cyan-200",
        hoverBorder: "hover:border-cyan-300"
    }
];

// --- EXPLICITLY REGISTER FONTS TO BYPASS TURBOPACK/WEBPACK CRASHES ---
Font.register({
    family: 'Roboto',
    fonts: [
        { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf', fontWeight: 'normal' },
        { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf', fontWeight: 'bold' },
        { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-black-webfont.ttf', fontWeight: 'extrabold' },
        { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-black-webfont.ttf', fontWeight: 'heavy' }
    ]
});

const pdfStyles = StyleSheet.create({
    // FIXED: Changed Helvetica to Roboto
    page: { backgroundColor: '#FFFFFF', fontFamily: 'Roboto', paddingTop: 0, paddingBottom: 80 },
    hero: { backgroundColor: '#922B21', padding: 36, paddingBottom: 44 },
    heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    heroMain: { flexDirection: 'row', justifyContent: 'space-between' },
    heroTopText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, letterSpacing: 0.5, textTransform: 'uppercase', fontWeight: 'bold' },
    titleContainer: { flex: 1, paddingRight: 20 },
    badge: { backgroundColor: '#D4A017', color: '#1a1a1a', fontSize: 8, padding: '6 12', borderRadius: 3, alignSelf: 'flex-start', marginBottom: 16, textTransform: 'uppercase', fontWeight: 'extrabold', letterSpacing: 1.5 },
    // FIXED: Changed Times-Roman to Roboto
    title: { color: '#FFFFFF', fontSize: 34, fontFamily: 'Roboto', marginBottom: 12, textTransform: 'capitalize' },
    description: { color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 1.5, marginBottom: 24 },
    statsRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    statBadge: { backgroundColor: 'rgba(255,255,255,0.15)', border: '1pt solid rgba(255,255,255,0.3)', color: '#FFFFFF', fontSize: 9, fontWeight: 'bold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    statBadgePrimary: { backgroundColor: '#FFFFFF', color: '#C0392B', fontSize: 9, fontWeight: 'extrabold', padding: '8 14', borderRadius: 5, textTransform: 'uppercase' },
    
    metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 15 },
    metaBox: { backgroundColor: 'rgba(255,255,255,0.1)', padding: 8, borderRadius: 4, border: '1pt solid rgba(255,255,255,0.2)' },
    metaLabel: { fontSize: 6, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', marginBottom: 2 },
    metaValue: { fontSize: 10, color: '#ffffff', fontWeight: 'bold' },
    bulletRow: { flexDirection: 'row', marginBottom: 6, paddingLeft: 10, paddingRight: 20 },
    bullet: { width: 4, height: 4, backgroundColor: '#D4A017', borderRadius: 2, marginTop: 4, marginRight: 8 },
    bulletText: { fontSize: 10, color: '#4a5568', flex: 1, lineHeight: 1.4 },
    descText: { fontSize: 9, color: '#64748b', marginTop: 6, lineHeight: 1.4 },

    logoContainer: { width: 140, height: 60, backgroundColor: 'rgba(255,255,255,0.95)', padding: 8, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
    logo: { width: '100%', height: '100%', objectFit: 'contain' },
    logoText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, marginTop: 8, textAlign: 'center', textTransform: 'uppercase', fontWeight: 'bold' },
    goldDivider: { height: 5, backgroundColor: '#D4A017' },
    content: { padding: 36 },
    sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
    sectionNumber: { width: 32, height: 32, backgroundColor: '#C0392B', borderRadius: 8, color: '#FFFFFF', fontSize: 14, textAlign: 'center', paddingTop: 8, marginRight: 12, fontWeight: 'heavy' },
    sectionTitle: { fontSize: 14, fontWeight: 'extrabold', textTransform: 'uppercase', color: '#1a1a1a', letterSpacing: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', width: '100%' },
    moduleCard: { width: '48%', flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', border: '1pt solid #e9ecef', borderRadius: 6, padding: 12, marginBottom: 12 },
    moduleIconBox: { width: 28, height: 28, backgroundColor: '#C0392B', borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
    moduleTitle: { fontSize: 10, fontWeight: 'bold', color: '#343a40', flex: 1 },
    moduleNumber: { backgroundColor: '#e9ecef', color: '#495057', fontSize: 8, fontWeight: 'extrabold', width: 18, height: 18, borderRadius: 9, textAlign: 'center', paddingTop: 4 },
    examCard: { width: '48%', border: '1pt solid #c6d4f5', borderRadius: 10, marginBottom: 16, overflow: 'hidden' },
    examHeader: { backgroundColor: '#2C3E8C', padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    examHeaderRed: { backgroundColor: '#922B21' },
    examSubtext: { color: 'rgba(255,255,255,0.8)', fontSize: 7, textTransform: 'uppercase', fontWeight: 'bold', marginBottom: 3 },
    examCategory: { color: '#FFFFFF', fontSize: 12, textTransform: 'uppercase', fontWeight: 'extrabold' },
    durationBadge: { backgroundColor: 'rgba(255,255,255,0.15)', padding: '6 10', borderRadius: 6, alignItems: 'center' },
    tableHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#f8f9fa', padding: '10 14', borderBottom: '1pt solid #e9ecef' },
    tableHeaderText: { fontSize: 8, fontWeight: 'bold', color: '#6c757d', textTransform: 'uppercase' },
    subjectRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '12 14', borderBottom: '1pt solid #f1f3f5' },
    subjectName: { fontSize: 10, fontWeight: 'bold', color: '#212529' },
    subjectMarks: { backgroundColor: '#f1f4fb', color: '#2C3E8C', fontSize: 11, fontWeight: 'extrabold', padding: '6 12', borderRadius: 6, border: '1pt solid #c6d4f5' },
    subjectMarksRed: { backgroundColor: '#fdf3f3', color: '#C0392B', border: '1pt solid #f5c6c6' },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '14 14', backgroundColor: '#eff2ff', borderTop: '2pt solid #2C3E8C' },
    totalRowRed: { backgroundColor: '#fef2f2', borderTop: '2pt solid #C0392B' },
    totalText: { fontSize: 10, textTransform: 'uppercase', color: '#1a2563', fontWeight: 'extrabold' },
    totalNumber: { fontSize: 14, color: '#2C3E8C', fontWeight: 'extrabold' },
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#1a1a2e', padding: '18 36', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    footerTextBold: { color: '#FFFFFF', fontSize: 10, fontWeight: 'extrabold', letterSpacing: 0.5 },
    footerTextLight: { color: 'rgba(255,255,255,0.6)', fontSize: 7, textTransform: 'uppercase', marginTop: 3 },
    footerRightText: { color: '#D4A017', fontSize: 9, fontWeight: 'extrabold', textAlign: 'right', textTransform: 'uppercase', letterSpacing: 1 }
});

const SyllabusPDFDocument = ({ syllabus }) => {
    const dbName = (syllabus.course_name || "").trim().toUpperCase();
    const displayTitle = (syllabus.meta?.display_title || "").trim().toUpperCase();
    const isDiploma = dbName.startsWith('D') || displayTitle.includes('DIPLOMA');

    const exams = syllabus.exams || [];
    const examRows = [];
    const chunkSize = isDiploma ? 1 : 2; 
    for (let i = 0; i < exams.length; i += chunkSize) {
        examRows.push(exams.slice(i, i + chunkSize));
    }
    
    const isBeginnerCourse = dbName === "BEGINNER I" || dbName === "BEGINNER-II";

    return (
        <Document>
            <Page size="A4" style={pdfStyles.page}>
                <View style={pdfStyles.hero}>
                    <View style={pdfStyles.heroTopBar}>
                        <Text style={pdfStyles.heroTopText}>Official Academic Curriculum Document</Text>
                        <Text style={pdfStyles.heroTopText}>{new Date().getFullYear()} Academic Year</Text>
                    </View>
                    <View style={pdfStyles.heroMain}>
                        <View style={pdfStyles.titleContainer}>
                            <Text style={pdfStyles.badge}>CFAC Course Syllabus</Text>
                            <Text style={pdfStyles.title}>{syllabus.meta?.display_title || syllabus.course_name}</Text>
                            <Text style={pdfStyles.description}>{syllabus.description}</Text>
                            
                            <View style={pdfStyles.statsRow}>
                                {syllabus.target_age && (<Text style={pdfStyles.statBadge}>Age Group: {syllabus.target_age}</Text>)}
                                <Text style={pdfStyles.statBadgePrimary}>Total Marks: {syllabus.total_marks}</Text>
                            </View>

                            {isDiploma && syllabus.meta && (
                                <View style={pdfStyles.metaGrid}>
                                    {syllabus.meta.course_code && (
                                        <View style={pdfStyles.metaBox}><Text style={pdfStyles.metaLabel}>Code</Text><Text style={pdfStyles.metaValue}>{syllabus.meta.course_code}</Text></View>
                                    )}
                                    {syllabus.meta.credits && (
                                        <View style={pdfStyles.metaBox}><Text style={pdfStyles.metaLabel}>Credits</Text><Text style={pdfStyles.metaValue}>{syllabus.meta.credits}</Text></View>
                                    )}
                                    {syllabus.meta.duration && (
                                        <View style={pdfStyles.metaBox}><Text style={pdfStyles.metaLabel}>Duration</Text><Text style={pdfStyles.metaValue}>{syllabus.meta.duration}</Text></View>
                                    )}
                                </View>
                            )}
                        </View>
                        <View style={{ alignItems: 'center' }}>
                            <View style={pdfStyles.logoContainer}>
                                <PDFImage src="/logo 2.png" style={pdfStyles.logo} />
                            </View>
                            <Text style={pdfStyles.logoText}>Contemporary Foundation</Text>
                            <Text style={pdfStyles.logoText}>For Art & Craft</Text>
                        </View>
                    </View>
                </View>
                <View style={pdfStyles.goldDivider}></View>
                
                <View style={pdfStyles.content}>
                    {(isDiploma && (syllabus.objectives?.length > 0 || syllabus.outcomes?.length > 0)) && (
                        <View wrap={false} style={{ marginBottom: 20 }}>
                            {syllabus.objectives?.length > 0 && (
                                <View style={{ marginBottom: 15 }}>
                                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 8, textTransform: 'uppercase' }}>Course Objectives</Text>
                                    {syllabus.objectives.map((obj, i) => (
                                        <View key={i} style={pdfStyles.bulletRow}>
                                            <View style={pdfStyles.bullet} />
                                            <Text style={pdfStyles.bulletText}>{obj}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                            {syllabus.outcomes?.length > 0 && (
                                <View style={{ marginBottom: 15 }}>
                                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1a1a1a', marginBottom: 8, textTransform: 'uppercase' }}>Learning Outcomes</Text>
                                    {syllabus.outcomes.map((out, i) => (
                                        <View key={i} style={pdfStyles.bulletRow}>
                                            <View style={pdfStyles.bullet} />
                                            <Text style={pdfStyles.bulletText}>{out}</Text>
                                        </View>
                                    ))}
                                </View>
                            )}
                        </View>
                    )}

                    <View style={pdfStyles.sectionHeader}>
                        <Text style={pdfStyles.sectionNumber}>1</Text>
                        <Text style={pdfStyles.sectionTitle}>Core Curriculum</Text>
                    </View>

                    <View style={pdfStyles.grid}>
                        {syllabus.topics && syllabus.topics.map((topic, idx) => (
                            <View key={idx} style={[pdfStyles.moduleCard, isDiploma ? { width: '100%', flexDirection: 'column', alignItems: 'flex-start' } : {}]} wrap={false}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                                    <View style={pdfStyles.moduleIconBox}>
                                        <Svg viewBox="0 0 24 24" width={14} height={14}>
                                            <Path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                            <Path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                                        </Svg>
                                    </View>
                                    <Text style={pdfStyles.moduleTitle}>{topic.title}</Text>
                                    <Text style={pdfStyles.moduleNumber}>{idx + 1}</Text>
                                </View>
                                {isDiploma && topic.description && (
                                    <Text style={[pdfStyles.descText, { marginLeft: 38 }]}>{topic.description}</Text>
                                )}
                            </View>
                        ))}
                    </View>

                    <View break={!isBeginnerCourse} style={[pdfStyles.sectionHeader, { marginTop: 24 }]}>
                        <Text style={[pdfStyles.sectionNumber, { backgroundColor: '#922B21' }]}>2</Text>
                        <Text style={pdfStyles.sectionTitle}>Examination & Grading Structure</Text>
                    </View>

                    {examRows.map((row, rowIdx) => (
                        <View key={rowIdx} wrap={false} style={{ width: '100%' }}>
                            <View style={pdfStyles.grid}>
                                {row.map((examCat, colIdx) => {
                                    const globalIdx = rowIdx * chunkSize + colIdx;
                                    const isFirst = globalIdx === 0;
                                    return (
                                        <View key={globalIdx} style={[pdfStyles.examCard, isFirst ? { borderColor: '#f5c6c6' } : {}, isDiploma ? { width: '100%' } : {}]}>
                                            <View style={[pdfStyles.examHeader, isFirst ? pdfStyles.examHeaderRed : {}]}>
                                                <View>
                                                    <Text style={pdfStyles.examSubtext}>Assessment Phase {globalIdx + 1}</Text>
                                                    <Text style={pdfStyles.examCategory}>{examCat.category}</Text>
                                                </View>
                                                <View style={pdfStyles.durationBadge}>
                                                    <Text style={pdfStyles.examSubtext}>Duration</Text>
                                                    <Text style={{ color: '#fff', fontSize: 11, fontWeight: 'extrabold' }}>{examCat.total_time}</Text>
                                                </View>
                                            </View>
                                            <View style={pdfStyles.tableHeader}>
                                                <Text style={pdfStyles.tableHeaderText}>Subject Allocation</Text>
                                                <Text style={pdfStyles.tableHeaderText}>Max Marks</Text>
                                            </View>
                                            {examCat.subjects && examCat.subjects.map((sub, subIdx) => (
                                                <View key={subIdx} style={[pdfStyles.subjectRow, isDiploma ? { flexDirection: 'column', alignItems: 'flex-start' } : {}]}>
                                                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                                                        <Text style={[pdfStyles.subjectName, { flex: 1 }]}>{sub.name}</Text>
                                                        <Text style={[pdfStyles.subjectMarks, isFirst ? pdfStyles.subjectMarksRed : {}]}>{sub.marks}</Text>
                                                    </View>
                                                    {sub.description && (
                                                        <Text style={[pdfStyles.descText, { width: '100%' }]}>{sub.description}</Text>
                                                    )}
                                                </View>
                                            ))}
                                            <View style={[pdfStyles.totalRow, isFirst ? pdfStyles.totalRowRed : {}]}>
                                                <Text style={[pdfStyles.totalText, isFirst ? { color: '#922B21' } : {}]}>Section Total</Text>
                                                <Text style={[pdfStyles.totalNumber, isFirst ? { color: '#C0392B' } : {}]}>
                                                    {examCat.subjects ? examCat.subjects.reduce((sum, s) => sum + parseInt(s.marks || 0), 0) : 0}
                                                </Text>
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>
                        </View>
                    ))}
                </View>
                <View style={pdfStyles.footer} fixed>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ backgroundColor: '#fff', padding: 4, borderRadius: 4, marginRight: 12, width: 26, height: 26, justifyContent: 'center', alignItems: 'center' }}>
                            <PDFImage src="/logo 2.png" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        </View>
                        <View>
                            <Text style={pdfStyles.footerTextBold}>CFAC Automated System</Text>
                            <Text style={pdfStyles.footerTextLight}>Digital copy generated from My CFAC Portal</Text>
                        </View>
                    </View>
                    <View>
                        <Text style={pdfStyles.footerRightText}>www.cfac.in</Text>
                        <Text style={pdfStyles.footerTextLight}>Contemporary Foundation for Art & Craft</Text>
                    </View>
                </View>
            </Page>
        </Document>
    );
};

export default function AdminMasterSyllabus() {
    const [allSyllabuses, setAllSyllabuses] = useState([]);
    const [activeSyllabus, setActiveSyllabus] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [theme, setTheme] = useState(appThemes[0]);
    const [isClient, setIsClient] = useState(false);

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
	
	const [streamsList, setStreamsList] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState("");
    
    // Viewer Stream-wise filter state
    const [viewerSelectedStream, setViewerSelectedStream] = useState("Art & Craft");

    // Accordion states for the Diploma / Detailed Preview
    const [previewActiveModule, setPreviewActiveModule] = useState(null);
    const [previewActiveAssessment, setPreviewActiveAssessment] = useState(null);

    const iconMap = {
        FaAdjust: <FaAdjust />, FaAppleAlt: <FaAppleAlt />, FaBook: <FaBook />, FaBookOpen: <FaBookOpen />, FaBrain: <FaBrain />, FaCube: <FaCube />, 
        FaCut: <FaCut />, FaDraftingCompass: <FaDraftingCompass />, FaEye: <FaEye />, FaFeatherAlt: <FaFeatherAlt />, FaFillDrip: <FaFillDrip />, FaFont: <FaFont />, 
        FaGraduationCap: <FaGraduationCap />, FaHands: <FaHands />, FaHandsHelping: <FaHandsHelping />, FaHeart: <FaHeart />, FaLandmark: <FaLandmark />, 
        FaLeaf: <FaLeaf />, FaLightbulb: <FaLightbulb />, FaMountain: <FaMountain />, FaPaintBrush: <FaPaintBrush />, FaPalette: <FaPalette />, FaPaw: <FaPaw />, 
        FaPencilAlt: <FaPencilAlt />, FaPencilRuler: <FaPencilRuler />, FaPenFancy: <FaPenFancy />, FaPenNib: <FaPenNib />, FaPortrait: <FaPortrait />, 
        FaRecycle: <FaRecycle />, FaRedo: <FaRedo />, FaRoute: <FaRoute />, FaSearch: <FaSearch />, FaSearchPlus: <FaSearchPlus />, FaShapes: <FaShapes />, 
        FaSprayCan: <FaSprayCan />, FaTheaterMasks: <FaTheaterMasks />, FaTint: <FaTint />, FaTree: <FaTree />, FaUser: <FaUser />, FaUserCircle: <FaUserCircle />, 
        FaUserPlus: <FaUserPlus />, FaUsers: <FaUsers />, FaWater: <FaWater />, FaCamera: <FaCamera />, FaCubes: <FaCubes />, FaFeather: <FaFeather />,
        FaFileSignature: <FaFileSignature />, FaGlobe: <FaGlobe />, FaHammer: <FaHammer />, FaImages: <FaImages />, FaObjectGroup: <FaObjectGroup />, FaUserFriends: <FaUserFriends />,
        FaMusic: <FaMusic />, FaMicrophone: <FaMicrophone />
    };

    // Helper to determine stream of a course
    const getStreamName = (item) => {
        if (!item) return "Art & Craft";
        if (item.stream) return item.stream;
        const name = (item.course_name || "").toUpperCase();
        if (name.includes("DANCE") || name.includes("KATHAK") || name.includes("BHARATANATYAM")) return "Dance";
        if (name.includes("MUSIC") || name.includes("VOCAL") || name.includes("TABLA") || name.includes("GUITAR")) return "Music";
        if (name.includes("DRAMA") || name.includes("THEATRE") || name.includes("ACTING")) return "Drama";
        return "Art & Craft";
    };

    useEffect(() => {
        setIsClient(true); 
        const fetchAllSyllabuses = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/syllabus/all`);
                const data = await res.json();
                if (res.ok && data.length > 0) {
                    setAllSyllabuses(data);
                    // Default selection
                    const firstArt = data.find(c => getStreamName(c).toLowerCase().includes("art")) || data[0];
                    handleCourseSelect(firstArt);
                    setViewerSelectedStream(getStreamName(firstArt));
                }
            } catch (e) {
                console.error("Failed to connect to the curriculum server.");
            } finally {
                setIsLoading(false);
            }
        };

        const fetchStreams = async () => {
            try {
                const res = await fetch(`http://localhost:5000/api/streams`);
                const data = await res.json();
                if (res.ok) setStreamsList(data);
            } catch (e) {
                console.error("Failed to fetch streams.");
            }
        };

        fetchAllSyllabuses();
        fetchStreams();
    }, []);

    const handleCourseSelect = (syllabusObj) => {
        if (!syllabusObj) return;
        setActiveSyllabus(syllabusObj);
        
        // Generates the standard theme index (for Art & Craft)
        let hash = 0;
        const name = syllabusObj.course_name || "";
        for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
        setTheme(appThemes[Math.abs(hash) % appThemes.length]);
        
        setPreviewActiveModule(null);
        setPreviewActiveAssessment(null);
    };

    // Unique list of streams derived from syllabuses and streamsList
    const availableStreams = useMemo(() => {
        const streamSet = new Set(["Art & Craft"]);
        allSyllabuses.forEach(s => {
            const str = getStreamName(s);
            if (str) streamSet.add(str);
        });
        streamsList.forEach(s => {
            if (s.category) streamSet.add(s.category);
        });
        return Array.from(streamSet);
    }, [allSyllabuses, streamsList]);

    // Courses matching the currently selected stream in the top tab
    const filteredCoursesByStream = useMemo(() => {
        return allSyllabuses.filter(s => {
            const courseStream = getStreamName(s).trim().toLowerCase();
            return courseStream === viewerSelectedStream.trim().toLowerCase();
        });
    }, [allSyllabuses, viewerSelectedStream]);

    // Check if the current course belongs to Art & Craft
    const currentIsArtAndCraft = useMemo(() => {
        if (!activeSyllabus) return false;
        const str = getStreamName(activeSyllabus).toLowerCase();
        return str.includes("art") || str.includes("craft") || str.includes("fine art");
    }, [activeSyllabus]);

    // Generate Dynamic Theme for Performing Arts based on string hash
    const paTheme = useMemo(() => {
        if (!activeSyllabus) return performingArtsThemes[0];
        const str = (getStreamName(activeSyllabus) + "-" + (activeSyllabus.course_name || "")).toLowerCase();
        let hash = 0;
        for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
        return performingArtsThemes[Math.abs(hash) % performingArtsThemes.length];
    }, [activeSyllabus]);


    const handleEditClick = () => {
        const copy = JSON.parse(JSON.stringify(activeSyllabus));
        if (!copy.topics) copy.topics = [];
        if (!copy.exams) copy.exams = [];
        
        try { copy.meta = typeof copy.meta_json === 'string' ? JSON.parse(copy.meta_json) : (copy.meta_json || copy.meta || {}); } catch(e) { copy.meta = {}; }
        try { copy.objectives = typeof copy.objectives_json === 'string' ? JSON.parse(copy.objectives_json) : (copy.objectives_json || copy.objectives || []); } catch(e) { copy.objectives = []; }
        try { copy.outcomes = typeof copy.outcomes_json === 'string' ? JSON.parse(copy.outcomes_json) : (copy.outcomes_json || copy.outcomes || []); } catch(e) { copy.outcomes = []; }
        
        const dbName = (copy.course_name || "").trim().toUpperCase();
        const diplomaCoursesList = ["DADP I", "DADP II", "DADP III", "DADP IV"];
        copy.course_type = diplomaCoursesList.some(c => c.toUpperCase() === dbName) ? 'Diploma' : 'Certificate';
        
        setSelectedCategory(copy.stream || getStreamName(copy));
		setFormData(copy);
        setIsEditing(true);
    };

    const handleCreateNewClick = () => {
        setSelectedCategory(viewerSelectedStream || "Art & Craft");
        setFormData({
            stream: viewerSelectedStream || "Art & Craft",
            course_name: "",
            course_type: "Certificate", 
            description: "",
            target_age: "",
            total_marks: "100",
            topics: [{ title: "", icon: "FaBook", description: "" }],
            exams: [{ category: "Assessment Phase", total_time: "90 mins", subjects: [{ name: "", marks: "50", description: "" }] }],
            meta: { course_code: "", credits: "", contact_hours: "", duration: "" },
            objectives: [""],
            outcomes: [""]
        });
        setIsEditing(true);
    };

    const handleTopicChange = (index, field, value) => {
        const newTopics = [...formData.topics];
        newTopics[index][field] = value;
        setFormData({...formData, topics: newTopics});
    };
    const addTopic = () => setFormData({...formData, topics: [...formData.topics, { title: "", icon: "FaBook", description: "" }]});
    const removeTopic = (index) => setFormData({...formData, topics: formData.topics.filter((_, i) => i !== index)});

    const handleExamChange = (index, field, value) => {
        const newExams = [...formData.exams];
        newExams[index][field] = value;
        setFormData({...formData, exams: newExams});
    };
    const addExam = () => setFormData({...formData, exams: [...formData.exams, { category: "New Phase", total_time: "60 mins", subjects: [{ name: "Subject", marks: "50", description: "" }] }]});
    const removeExam = (index) => setFormData({...formData, exams: formData.exams.filter((_, i) => i !== index)});

    const handleSubjectChange = (examIndex, subIndex, field, value) => {
        const newExams = [...formData.exams];
        newExams[examIndex].subjects[subIndex][field] = value;
        setFormData({...formData, exams: newExams});
    };
    const addSubject = (examIndex) => {
        const newExams = [...formData.exams];
        if (!newExams[examIndex].subjects) newExams[examIndex].subjects = [];
        newExams[examIndex].subjects.push({ name: "", marks: "50", description: "" });
        setFormData({...formData, exams: newExams});
    };
    const removeSubject = (examIndex, subIndex) => {
        const newExams = [...formData.exams];
        newExams[examIndex].subjects = newExams[examIndex].subjects.filter((_, i) => i !== subIndex);
        setFormData({...formData, exams: newExams});
    };

    const handleObjectiveChange = (index, value) => {
        const newObj = [...formData.objectives];
        newObj[index] = value;
        setFormData({...formData, objectives: newObj});
    };
    const handleOutcomeChange = (index, value) => {
        const newOut = [...formData.outcomes];
        newOut[index] = value;
        setFormData({...formData, outcomes: newOut});
    };

    const handleSaveSyllabus = async () => {
        setIsSaving(true);
        try {
            const isNew = !formData.id;
            const url = isNew ? `http://localhost:5000/api/syllabus/create` : `http://localhost:5000/api/syllabus/update/${formData.id}`;
            const res = await fetch(url, {
                method: isNew ? 'POST' : 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            if (res.ok) {
                alert("Syllabus saved successfully!");
                setIsEditing(false);
                window.location.reload(); 
            } else {
                alert("Failed to save syllabus to database. Make sure backend is updated.");
            }
        } catch (error) {
            console.error(error);
            alert("Error saving data.");
        } finally {
            setIsSaving(false);
        }
    };

    const getSemester = (dbName, displayTitle) => {
        const combinedName = (dbName || "") + " " + (displayTitle || "");
        const match = combinedName.match(/\b(I|II|III|IV|V|VI|VII|VIII)\b/i);
        return match ? match[0].toUpperCase() : null;
    };

    const renderDuration = (durationStr) => {
        if (!durationStr) return null;
        const parts = durationStr.split('(');
        if (parts.length > 1) {
            return (
                <div className="text-sm font-bold text-slate-800 flex flex-col items-center leading-tight mt-1">
                    <span>{parts[0].trim()}</span>
                    <span className="text-[11px] text-slate-500 font-medium">({parts[1]}</span>
                </div>
            );
        }
        return <div className="text-sm font-bold text-slate-800 mt-1">{durationStr}</div>;
    };

    if (isLoading) return (
        <div className="h-screen flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin mb-4"></div>
            <p className="text-slate-400 font-bold tracking-widest text-xs">LOADING MASTER DATABASE...</p>
        </div>
    );

    const dbName = (activeSyllabus?.course_name || "").trim().toUpperCase();
    const diplomaCoursesList = ["DADP I", "DADP II", "DADP III", "DADP IV"];
    const isDiplomaPreview = diplomaCoursesList.some(c => c.toUpperCase() === dbName);
    const previewSemester = getSemester(activeSyllabus?.course_name, activeSyllabus?.meta?.display_title);

    return (
        <div className="w-full font-sans relative">
            
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Master Curriculum Database</h1>
                    <p className="text-slate-500 font-medium mt-1">Viewing all {allSyllabuses.length} active courses across the CFAC network.</p>
                </div>
                
                <div className="flex flex-wrap gap-3">
                    {activeSyllabus && !isEditing && (
                        <button onClick={handleEditClick} className="flex items-center gap-2 px-6 py-4 rounded-xl font-black text-sm uppercase tracking-widest transition-all bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-sm">
                            ✏️ Edit Course
                        </button>
                    )}
                    {isClient && activeSyllabus && !isEditing && (
                        <PDFDownloadLink
                            document={<SyllabusPDFDocument syllabus={activeSyllabus} />}
                            fileName={`CFAC_Syllabus_${activeSyllabus.course_name.replace(/\s+/g, "_")}.pdf`}
                            className="flex items-center gap-3 px-8 py-4 rounded-xl font-black text-sm uppercase tracking-widest transition-all bg-rose-600 hover:bg-rose-700 text-white shadow-xl shadow-rose-600/20 active:scale-95"
                        >
                            {({ loading }) => loading ? (<><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Generating...</>) : (<><FaFilePdf className="text-xl" /> Export Brochure</>)}
                        </PDFDownloadLink>
                    )}
                </div>
            </div>

            {/* ================= STREAM & YEAR SELECTION BAR ================= */}
            {!isEditing && (
                <div className="mb-10 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
                    {/* STEP 1: STREAM SELECTION */}
                    <div>
                        <div className="flex items-center justify-between mb-2.5">
                            <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-rose-500 inline-block"></span>
                                Step 1: Select Discipline / Stream
                            </span>
                            <span className="text-xs text-slate-400 font-semibold">{availableStreams.length} Streams</span>
                        </div>
                        <div className="flex gap-2.5 overflow-x-auto pb-2 custom-scrollbar">
                            {availableStreams.map((stream, idx) => {
                                const isSelected = viewerSelectedStream.toLowerCase() === stream.toLowerCase();
                                return (
                                    <button
                                        key={idx}
                                        onClick={() => {
                                            setViewerSelectedStream(stream);
                                            const matches = allSyllabuses.filter(s => getStreamName(s).toLowerCase() === stream.toLowerCase());
                                            if (matches.length > 0) handleCourseSelect(matches[0]);
                                        }}
                                        className={`px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all shrink-0 ${
                                            isSelected 
                                                ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10 scale-102' 
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {stream}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="border-t border-slate-100"></div>

                    {/* STEP 2: YEAR / COURSE SELECTION */}
                    <div>
                        <div className="flex items-center justify-between mb-2.5">
                            <span className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
                                Step 2: Select Course / Year ({viewerSelectedStream})
                            </span>
                            <span className="text-xs text-slate-400 font-semibold">{filteredCoursesByStream.length} Courses</span>
                        </div>
                        
                        <div className="flex gap-2.5 overflow-x-auto pb-2 custom-scrollbar items-center">
                            {filteredCoursesByStream.length > 0 ? (
                                filteredCoursesByStream.map((course, idx) => {
                                    const isSelected = activeSyllabus?.id === course.id;
                                    // Use PA theme styling if it's not Art & Craft
                                    const isArt = getStreamName(course).toLowerCase().includes('art') || getStreamName(course).toLowerCase().includes('craft');
                                    
                                    return (
                                        <button 
                                            key={idx}
                                            onClick={() => handleCourseSelect(course)}
                                            className={`shrink-0 px-5 py-2.5 rounded-full font-bold text-sm transition-all border ${
                                                isSelected 
                                                    ? isArt 
                                                        ? `${theme.pill} border-transparent shadow-md transform scale-105`
                                                        : `${paTheme.pillBg} ${paTheme.pillText} border-transparent shadow-md transform scale-105`
                                                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                                            }`}
                                        >
                                            {course.course_name}
                                        </button>
                                    );
                                })
                            ) : (
                                <p className="text-xs font-medium text-slate-400 italic py-2">No syllabuses uploaded yet under {viewerSelectedStream}. Click create to add one.</p>
                            )}

                            <button onClick={handleCreateNewClick} className="shrink-0 px-5 py-2.5 rounded-full font-bold text-sm transition-all border border-dashed border-slate-300 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                                + Create New Course
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-slate-50 p-8 rounded-3xl border border-slate-200">
                {isEditing ? (
                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
                        <div className="flex justify-between items-center mb-8 border-b border-slate-100 pb-6">
                            <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                                {formData.id ? "✏️ Edit Syllabus Entry" : "✨ Create New Syllabus Entry"}
                            </h2>
                            <div className="flex gap-3">
                                <button onClick={() => setIsEditing(false)} className="px-5 py-2.5 text-slate-500 hover:bg-slate-100 rounded-lg font-bold">Cancel</button>
                                <button onClick={handleSaveSyllabus} disabled={isSaving} className="px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-black tracking-wide shadow-lg shadow-emerald-600/20 active:scale-95 transition-all">
                                    {isSaving ? "Saving..." : "💾 Save Changes"}
                                </button>
                            </div>
                        </div>

                        {/* ================= COURSE TYPE TOGGLE ================= */}
                        <div className="mb-8 bg-slate-50 p-6 rounded-2xl border border-slate-100">
                            <label className="block text-xs font-black text-slate-500 mb-3 uppercase tracking-widest text-center">Select Syllabus Layout & Features</label>
                            <div className="flex gap-4">
                                <button 
                                    onClick={() => setFormData({...formData, course_type: 'Certificate'})} 
                                    className={`flex-1 p-4 rounded-xl font-bold border-2 transition-all ${formData.course_type === 'Certificate' ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}
                                >
                                    Standard Certificate Course
                                </button>
                                <button 
                                    onClick={() => setFormData({...formData, course_type: 'Diploma'})} 
                                    className={`flex-1 p-4 rounded-xl font-bold border-2 transition-all ${formData.course_type === 'Diploma' ? 'border-amber-500 bg-amber-50 text-amber-700 shadow-sm' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'}`}
                                >
                                    Premium Diploma Program
                                </button>
                            </div>
                        </div>

                        {/* ================= BASIC INFO ================= */}
                        <h3 className="font-black text-slate-400 uppercase tracking-widest text-xs mb-4">Basic Information</h3>
                        <div className="grid grid-cols-2 gap-6 mb-10">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide flex items-center gap-2">
                                        Stream Category <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded text-[9px]">STEP 1</span>
                                    </label>
                                    <select 
                                        value={selectedCategory} 
                                        onChange={e => {
                                            setSelectedCategory(e.target.value);
                                            setFormData({...formData, course_name: "", stream: e.target.value});
                                        }} 
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none font-bold text-slate-800 cursor-pointer"
                                    >
                                        <option value="">Select Category...</option>
                                        {[...new Set([...streamsList.map(s => s.category), "Art & Craft", "Dance", "Music", "Drama"])].filter(Boolean).map((cat, i) => (
                                            <option key={i} value={cat}>{cat}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide flex items-center gap-2">
                                        Linked Course <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded text-[9px]">STEP 2</span>
                                    </label>
                                    <input 
                                        type="text"
                                        value={formData.course_name}
                                        onChange={e => setFormData({...formData, course_name: e.target.value, stream: selectedCategory})}
                                        placeholder="e.g. 1st Year Dance, Beg. I"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none font-bold text-slate-800"
                                    />
                                </div>
                                <p className="text-[10px] text-slate-400 mt-1 col-span-2">This links the syllabus directly to the correct students in the database.</p>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide text-indigo-600">
                                    Full Display Title (Optional)
                                </label>
                                <input 
                                    type="text" 
                                    value={formData.meta?.display_title || ''} 
                                    onChange={e => setFormData({...formData, meta: {...formData.meta, display_title: e.target.value}})} 
                                    placeholder="e.g. Diploma in Kathak & Classical Dance-I" 
                                    className="w-full p-3 bg-indigo-50/30 border border-indigo-200 rounded-xl focus:border-indigo-500 outline-none font-bold text-slate-800" 
                                />
                                <p className="text-[10px] text-slate-400 mt-1">This is what the student will actually see as the heading.</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4 col-span-2">
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Total Marks</label>
                                    <input type="text" value={formData.total_marks} onChange={e => setFormData({...formData, total_marks: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none font-bold text-slate-800" />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Target Age</label>
                                    <input type="text" value={formData.target_age} onChange={e => setFormData({...formData, target_age: e.target.value})} placeholder="e.g. 10+" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:border-emerald-500 outline-none font-bold text-slate-800" />
                                </div>
                            </div>
                            
                            <div className="col-span-2">
                                <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Description</label>
                                <textarea value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl h-24 focus:border-emerald-500 outline-none font-medium text-slate-700 leading-relaxed" />
                            </div>
                        </div>

                        {/* ================= PREMIUM DIPLOMA FIELDS ================= */}
                        {formData.course_type === 'Diploma' && (
                            <div className="mb-10 p-6 bg-amber-50/30 border border-amber-100 rounded-2xl">
                                <h3 className="font-black text-amber-600 uppercase tracking-widest text-xs mb-5">Premium Diploma Details</h3>
                                
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Program Code</label>
                                        <input type="text" value={formData.meta?.course_code || ''} onChange={e => setFormData({...formData, meta: {...formData.meta, course_code: e.target.value}})} placeholder="e.g. DADP101" className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:border-amber-400 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Credits (L-T-P-C)</label>
                                        <input type="text" value={formData.meta?.credits || ''} onChange={e => setFormData({...formData, meta: {...formData.meta, credits: e.target.value}})} placeholder="e.g. 1-1-2-4" className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:border-amber-400 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Contact Hours</label>
                                        <input type="text" value={formData.meta?.contact_hours || ''} onChange={e => setFormData({...formData, meta: {...formData.meta, contact_hours: e.target.value}})} placeholder="e.g. 6 hours per week" className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:border-amber-400 outline-none" />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-slate-500 mb-2 uppercase tracking-wide">Duration</label>
                                        <input type="text" value={formData.meta?.duration || ''} onChange={e => setFormData({...formData, meta: {...formData.meta, duration: e.target.value}})} placeholder="e.g. 6 Months (24 Weeks)" className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-800 focus:border-amber-400 outline-none" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide">Course Objectives</label>
                                            <button onClick={() => setFormData({...formData, objectives: [...formData.objectives, ""]})} className="text-[10px] uppercase tracking-widest font-black text-amber-600 hover:text-amber-700 bg-amber-100 px-2 py-1 rounded">+ Add</button>
                                        </div>
                                        <div className="space-y-2">
                                            {formData.objectives.map((obj, i) => (
                                                <div key={i} className="flex gap-2">
                                                    <input type="text" value={obj} onChange={e => handleObjectiveChange(i, e.target.value)} placeholder={`Objective ${i+1}`} className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:border-amber-500" />
                                                    <button onClick={() => setFormData({...formData, objectives: formData.objectives.filter((_, idx) => idx !== i)})} className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg"><FaTrash/></button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between items-center mb-3">
                                            <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wide">Learning Outcomes</label>
                                            <button onClick={() => setFormData({...formData, outcomes: [...formData.outcomes, ""]})} className="text-[10px] uppercase tracking-widest font-black text-emerald-600 hover:text-emerald-700 bg-emerald-100 px-2 py-1 rounded">+ Add</button>
                                        </div>
                                        <div className="space-y-2">
                                            {formData.outcomes.map((out, i) => (
                                                <div key={i} className="flex gap-2">
                                                    <input type="text" value={out} onChange={e => handleOutcomeChange(i, e.target.value)} placeholder={`Outcome ${i+1}`} className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-700 outline-none focus:border-emerald-500" />
                                                    <button onClick={() => setFormData({...formData, outcomes: formData.outcomes.filter((_, idx) => idx !== i)})} className="p-2 text-slate-400 hover:bg-red-50 hover:text-red-500 rounded-lg"><FaTrash/></button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        {/* ================= DYNAMIC TOPICS BUILDER ================= */}
                        <div className="mb-10">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-black text-slate-400 uppercase tracking-widest text-xs">Core Curriculum Topics</h3>
                                <button onClick={addTopic} className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg flex items-center gap-2"><FaPlus /> Add Topic</button>
                            </div>
                            <div className="space-y-3">
                                {formData.topics.map((topic, index) => (
                                    <div key={index} className="flex flex-col gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                                        <div className="flex gap-3 items-center">
                                            <div className="flex-1">
                                                <input type="text" value={topic.title} onChange={(e) => handleTopicChange(index, 'title', e.target.value)} placeholder="Topic Title" className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-sm font-bold" />
                                            </div>
                                            <div className="w-48">
                                                <input type="text" value={topic.icon} onChange={(e) => handleTopicChange(index, 'icon', e.target.value)} placeholder="Icon (e.g. FaBook)" className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-sm" />
                                            </div>
                                            <button onClick={() => removeTopic(index)} className="p-3 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg"><FaTrash /></button>
                                        </div>
                                        <textarea 
                                            value={topic.description || ''} 
                                            onChange={(e) => handleTopicChange(index, 'description', e.target.value)} 
                                            placeholder="Detailed description of this module... (Optional)" 
                                            className="w-full p-3 bg-white border border-slate-200 rounded-lg text-sm h-16 outline-none focus:border-amber-400 text-slate-600 resize-none" 
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* ================= DYNAMIC EXAMS BUILDER ================= */}
                        <div>
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-black text-slate-400 uppercase tracking-widest text-xs">Examination Phases</h3>
                                <button onClick={addExam} className="text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg flex items-center gap-2"><FaPlus /> Add Exam Phase</button>
                            </div>
                            
                            <div className="grid grid-cols-1 gap-6">
                                {formData.exams.map((exam, examIndex) => (
                                    <div key={examIndex} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                                        <div className="bg-slate-100 p-4 border-b border-slate-200 flex gap-4 items-center">
                                            <input type="text" value={exam.category} onChange={(e) => handleExamChange(examIndex, 'category', e.target.value)} placeholder="Phase Name (e.g. 1st Internal)" className="flex-1 p-2 bg-white border border-slate-200 rounded-lg font-black text-slate-700" />
                                            <input type="text" value={exam.total_time} onChange={(e) => handleExamChange(examIndex, 'total_time', e.target.value)} placeholder="Duration" className="w-32 p-2 bg-white border border-slate-200 rounded-lg font-bold text-sm" />
                                            <button onClick={() => removeExam(examIndex)} className="px-3 py-2 text-sm font-bold text-red-500 bg-red-50 hover:bg-red-100 rounded-lg flex items-center gap-2"><FaTrash /> Remove Phase</button>
                                        </div>
                                        
                                        <div className="p-4 space-y-3 bg-slate-50">
                                            <div className="flex justify-between items-center px-2 mb-2">
                                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Subjects in this Phase</span>
                                                <button onClick={() => addSubject(examIndex)} className="text-xs font-bold text-emerald-600 hover:text-emerald-700">+ Add Subject</button>
                                            </div>
                                            {(exam.subjects || []).map((sub, subIndex) => (
                                                <div key={subIndex} className="flex flex-col gap-2 bg-white p-3 border border-slate-100 rounded-xl shadow-sm">
                                                    <div className="flex gap-3 items-center">
                                                        <input type="text" value={sub.name} onChange={(e) => handleSubjectChange(examIndex, subIndex, 'name', e.target.value)} placeholder="Subject Name" className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold" />
                                                        <input type="number" value={sub.marks} onChange={(e) => handleSubjectChange(examIndex, subIndex, 'marks', e.target.value)} placeholder="Marks" className="w-24 p-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-center" />
                                                        <button onClick={() => removeSubject(examIndex, subIndex)} className="p-2 text-slate-400 hover:text-red-500"><FaTrash /></button>
                                                    </div>
                                                    <textarea 
                                                        value={sub.description || ''} 
                                                        onChange={(e) => handleSubjectChange(examIndex, subIndex, 'description', e.target.value)} 
                                                        placeholder="Optional: What will be covered in this subject..." 
                                                        className="w-full mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs h-14 outline-none focus:border-amber-400 text-slate-600 resize-none" 
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                    </div>
                ) : (
                    <AnimatePresence mode="wait">
                        {activeSyllabus && (
                            <motion.div key={activeSyllabus.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.3 }}>
                                
                                {isDiplomaPreview ? (
                                    // =========================================================
                                    // VIEW 1: DIPLOMA LAYOUT (KRMU only if Art & Craft)
                                    // =========================================================
                                    <div className="max-w-4xl mx-auto font-sans text-slate-900 bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-slate-200 pb-12">
                                        <div className="mb-6 border-b border-slate-100 pb-4 flex justify-between items-center">
                                            <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest">Premium Diploma Preview</span>
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{getStreamName(activeSyllabus)}</span>
                                        </div>

                                        {/* HERO SECTION */}
                                        <div className="bg-gradient-to-br from-white to-stone-50 border border-slate-200 rounded-[1.5rem] shadow-sm p-6 md:p-8 mb-6 relative overflow-hidden">
                                            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-amber-50/50 to-transparent rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                                            
                                            <div className="relative z-10 flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                                                <div className="flex-1">
                                                    {/* KRMU ONLY SHOWN IF ART & CRAFT */}
                                                    {currentIsArtAndCraft && (
                                                        <div className="inline-flex items-center gap-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg px-3 py-2 mb-4 shadow-sm">
                                                            <FaLandmark className="text-amber-600 text-[16px] shrink-0 opacity-90" />
                                                            <div className="flex flex-col">
                                                                <span className="font-bold text-amber-700/90 text-[8px] md:text-[9px] uppercase tracking-widest leading-tight">
                                                                    Approved by the academic team of
                                                                </span>
                                                                <span className="font-black text-amber-900 text-[11px] md:text-[12px] uppercase tracking-widest leading-tight">
                                                                    SOAD, K.R. Mangalam University
                                                                </span>
                                                            </div>
                                                        </div>
                                                    )}
                                                    
                                                    <h1 className="text-3xl md:text-4xl font-serif text-slate-900 font-bold leading-tight tracking-tight mb-3">
                                                        {activeSyllabus.meta?.display_title || activeSyllabus.course_name}
                                                    </h1>
                                                    <p className="text-slate-600 text-[15px] md:text-base max-w-3xl leading-relaxed">
                                                        {activeSyllabus.description}
                                                    </p>
                                                </div>
                                                {activeSyllabus.meta?.course_code && (
                                                    <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 shrink-0 text-center shadow-sm w-full md:w-auto mt-2 md:mt-0">
                                                        <p className="text-[11px] text-slate-500 uppercase tracking-widest font-bold mb-1">Program Code</p>
                                                        <p className="text-xl font-mono font-black text-slate-900">{activeSyllabus.meta.course_code}</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* COMPACT METADATA MATRIX */}
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
                                            {activeSyllabus.meta?.credits && (
                                                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                                                    <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Credits (L-T-P-C)</p>
                                                    <p className="text-base font-mono font-bold text-slate-800 mt-1">{activeSyllabus.meta.credits}</p>
                                                </div>
                                            )}
                                            {activeSyllabus.meta?.contact_hours && (
                                                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                                                    <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Contact Hours</p>
                                                    <p className="text-[15px] font-bold text-slate-800 mt-1">{activeSyllabus.meta.contact_hours}</p>
                                                </div>
                                            )}
                                            {activeSyllabus.meta?.duration && (
                                                <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                                                    <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Duration</p>
                                                    {renderDuration(activeSyllabus.meta.duration)}
                                                </div>
                                            )}
                                            <div className="bg-gradient-to-b from-amber-50 to-amber-100/50 border border-amber-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                                                <p className="text-[11px] font-bold tracking-widest text-amber-700 uppercase">Total Marks</p>
                                                <p className="text-2xl font-mono font-black text-amber-900 mt-1">{activeSyllabus.total_marks || '100'}</p>
                                            </div>
                                        </div>

                                        {/* OBJECTIVES & OUTCOMES */}
                                        {(activeSyllabus.objectives?.length > 0 || activeSyllabus.outcomes?.length > 0) && (
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
                                                {activeSyllabus.objectives?.length > 0 && (
                                                    <div className="bg-white rounded-[1.25rem] border border-slate-200 p-6 shadow-sm">
                                                        <h2 className="text-[15px] font-black text-slate-800 uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                                                            <FaBullseye className="text-amber-500 text-lg" /> Course Objectives
                                                        </h2>
                                                        <ul className="space-y-3">
                                                            {activeSyllabus.objectives.map((obj, i) => (
                                                                <li key={i} className="flex items-start gap-3 text-[14.5px] text-slate-600 leading-relaxed">
                                                                    <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-2 shrink-0"></div>
                                                                    <span>{obj}</span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                                {activeSyllabus.outcomes?.length > 0 && (
                                                    <div className="bg-white rounded-[1.25rem] border border-slate-200 p-6 shadow-sm">
                                                        <h2 className="text-[15px] font-black text-slate-800 uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                                                            <FaChartLine className="text-emerald-500 text-lg" /> Learning Outcomes
                                                        </h2>
                                                        <ul className="space-y-3">
                                                            {activeSyllabus.outcomes.map((out, i) => (
                                                                <li key={i} className="flex items-start gap-3 text-[14.5px] text-slate-600 leading-relaxed">
                                                                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-2 shrink-0"></div>
                                                                    <span>{out}</span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* MODULES */}
                                        <div className="mb-10">
                                            <div className="flex items-center gap-3 mb-5 px-1">
                                                <div className="w-1.5 h-6 bg-amber-500 rounded-full"></div>
                                                <h2 className="text-2xl font-serif font-bold text-slate-900">
                                                    {previewSemester ? `Syllabus & Topics Covered in Semester ${previewSemester}` : 'Syllabus & Topics Covered'}
                                                </h2>
                                            </div>
                                            <div className="flex flex-col gap-3">
                                                {activeSyllabus.topics && activeSyllabus.topics.map((topic, index) => (
                                                    <div key={index} className="bg-white border border-slate-200 rounded-[1.25rem] shadow-sm overflow-hidden transition-all hover:border-amber-200">
                                                        <button onClick={() => setPreviewActiveModule(previewActiveModule === index ? null : index)} className="w-full px-5 py-4 flex items-center justify-between text-left focus:outline-none">
                                                            <div className="flex items-center gap-4">
                                                                <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center text-xl border border-slate-100 shrink-0">
                                                                    {iconMap[topic.icon] || <FaBookOpen />}
                                                                </div>
                                                                <div>
                                                                    <span className="font-mono text-[10px] text-amber-600 font-bold tracking-widest uppercase block mb-1">
                                                                        MODULE {(index + 1).toString().padStart(2, '0')}
                                                                    </span>
                                                                    <h3 className="font-bold text-slate-900 text-[15px] md:text-base leading-tight pr-2">{topic.title}</h3>
                                                                </div>
                                                            </div>
                                                            <div className={`w-8 h-8 flex items-center justify-center rounded-full shrink-0 transition-colors ${previewActiveModule === index ? 'bg-amber-100 text-amber-700' : 'bg-slate-50 text-slate-400'}`}>
                                                                {previewActiveModule === index ? <FaChevronUp className="text-[11px]" /> : <FaChevronDown className="text-[11px]" />}
                                                            </div>
                                                        </button>
                                                        <AnimatePresence initial={false}>
                                                            {previewActiveModule === index && topic.description && (
                                                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} style={{ overflow: "hidden" }}>
                                                                    <div className="bg-slate-50/80 border-t border-slate-100">
                                                                        <div className="px-5 py-4 ml-[4rem] text-[14.5px] text-slate-600 leading-relaxed border-l-2 border-amber-300">{topic.description}</div>
                                                                    </div>
                                                                </motion.div>
                                                            )}
                                                        </AnimatePresence>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* ASSESSMENTS */}
                                        <div>
                                            <div className="flex items-center gap-3 mb-5 px-1">
                                                <div className="w-1.5 h-6 bg-slate-900 rounded-full"></div>
                                                <h2 className="text-2xl font-serif font-bold text-slate-900">
                                                    {previewSemester ? `Assessment Structure - Sem ${previewSemester}` : 'Assessment & Evaluation Rubric'}
                                                </h2>
                                            </div>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                                {activeSyllabus.exams && activeSyllabus.exams.map((examCat, catIndex) => {
                                                    const isInternal = examCat.category.toLowerCase().includes('internal') || examCat.category.toLowerCase().includes('cia');
                                                    const CatIcon = isInternal ? FaClipboardCheck : FaPenSquare;
                                                    const cardColor = isInternal ? 'border-blue-200 bg-blue-50/30' : 'border-emerald-200 bg-emerald-50/30';
                                                    const iconColor = isInternal ? 'text-blue-500 bg-blue-100' : 'text-emerald-500 bg-emerald-100';
                                                    const accentColor = isInternal ? 'bg-blue-400' : 'bg-emerald-400';

                                                    return (
                                                        <div key={catIndex} className={`bg-white rounded-[1.25rem] border ${cardColor} p-6 shadow-sm flex flex-col relative overflow-hidden`}>
                                                            <div className={`absolute top-0 left-0 right-0 h-1 ${accentColor}`}></div>
                                                            <div className="flex items-start gap-4 mb-5 pt-1">
                                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 ${iconColor}`}><CatIcon /></div>
                                                                <div className="flex-1 pr-1">
                                                                    <h3 className="font-serif font-bold text-slate-900 text-[16px] md:text-lg leading-snug mb-2">{examCat.category}</h3>
                                                                    {examCat.total_time && (
                                                                        <span className="inline-flex items-center gap-1.5 bg-white text-slate-500 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-widest border border-slate-200 shadow-sm"><FaClock /> {examCat.total_time}</span>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div className="mt-auto space-y-3">
                                                                {examCat.subjects && examCat.subjects.map((subject, subIdx) => {
                                                                    const isExpanded = previewActiveAssessment === `${catIndex}-${subIdx}`;
                                                                    return (
                                                                        <div key={subIdx} className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden transition-all hover:border-slate-300">
                                                                            <button onClick={() => setPreviewActiveAssessment(previewActiveAssessment === `${catIndex}-${subIdx}` ? null : `${catIndex}-${subIdx}`)} className={`w-full p-3.5 flex justify-between items-start text-left focus:outline-none ${subject.description ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default'}`}>
                                                                                <div className="flex items-start gap-3 pr-2 flex-1">
                                                                                    <div className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${accentColor}`}></div>
                                                                                    <span className="text-[14px] text-slate-700 font-bold leading-tight">{subject.name}</span>
                                                                                </div>
                                                                                <div className="flex items-center gap-2.5 shrink-0 mt-0.5">
                                                                                    <span className="font-mono font-black text-slate-900 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-[13px] shadow-sm whitespace-nowrap shrink-0">{subject.marks} Marks</span>
                                                                                    {subject.description && (
                                                                                        <span className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${isExpanded ? 'bg-slate-200 text-slate-600' : 'bg-slate-100 text-slate-400'}`}>
                                                                                            {isExpanded ? <FaChevronUp className="text-[10px]" /> : <FaChevronDown className="text-[10px]" />}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            </button>
                                                                            <AnimatePresence initial={false}>
                                                                                {isExpanded && subject.description && (
                                                                                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} style={{ overflow: "hidden" }}>
                                                                                        <div className="bg-slate-50 border-t border-slate-100">
                                                                                            <div className="px-4 py-3 text-[14px] text-slate-600 leading-relaxed border-l-2 border-slate-300 ml-2">{subject.description}</div>
                                                                                        </div>
                                                                                    </motion.div>
                                                                                )}
                                                                            </AnimatePresence>
                                                                        </div>
                                                                    );
                                                                })}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                ) : currentIsArtAndCraft ? (
                                    // =========================================================
                                    // VIEW 2: STANDARD ART & CRAFT CERTIFICATE LAYOUT
                                    // =========================================================
                                    <div className="max-w-4xl mx-auto">
                                        <div className="mb-6 border-b border-slate-200 pb-4 flex justify-between items-center">
                                            <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest">Standard Art & Craft Curriculum</span>
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Art & Craft Division</span>
                                        </div>
                                        <div className={`bg-gradient-to-br ${theme.bg} rounded-[2rem] p-10 text-white shadow-xl mb-10 relative overflow-hidden`}>
                                            <div className="absolute -top-10 -right-10 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl pointer-events-none"></div>
                                            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-black opacity-20 rounded-full blur-2xl pointer-events-none"></div>
                                            <div className="relative z-10 flex flex-col">
                                                <div className="flex flex-wrap gap-3 mb-6">
                                                    <span className={`px-4 py-2 backdrop-blur-md rounded-xl text-xs font-black uppercase tracking-widest border ${theme.badge}`}>
                                                        CFAC OFFICIAL SYLLABUS
                                                    </span>
                                                    {activeSyllabus.target_age && (
                                                        <span className={`px-4 py-2 backdrop-blur-md rounded-xl text-xs font-black uppercase tracking-widest border ${theme.badge}`}>
                                                            TARGET AGE: {activeSyllabus.target_age}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="mb-4">
                                                    <h1 className="text-5xl font-black tracking-tighter mb-4 uppercase drop-shadow-sm leading-none">
                                                        {activeSyllabus.meta?.display_title || activeSyllabus.course_name}
                                                    </h1>
                                                    <p className="text-white/85 text-lg font-medium max-w-3xl leading-relaxed">
                                                        {activeSyllabus.description}
                                                    </p>
                                                </div>
                                                <div className="border-t border-white/20 my-5"></div>
                                                
                                                {/* ONLY DISPLAYED FOR ART & CRAFT */}
                                                <div className="pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                                                    <div className="flex flex-col gap-4 border-l-2 border-white/30 pl-4">
                                                        <div className="flex flex-col gap-1">
                                                            <span className="text-xs tracking-wide text-white/80 font-semibold">Recognised by</span>
                                                            <span className="text-sm uppercase tracking-widest font-black text-white leading-tight">THE GLOBAL OPEN UNIVERSITY</span>
                                                        </div>
                                                        <div className="flex flex-col gap-1">
                                                            <span className="text-xs tracking-wide text-white/80 font-semibold">Approved by the academic team of</span>
                                                            <span className="text-sm uppercase tracking-widest font-black text-white leading-tight">SOAD, K.R MANGALAM UNIVERSITY</span>
                                                        </div>
                                                    </div>
                                                    {activeSyllabus.total_marks && (
                                                        <div className={`inline-flex items-center gap-2 px-5 py-3 backdrop-blur-md border rounded-xl shadow-sm self-start sm:self-end mt-4 sm:mt-0 ${theme.badge}`}>
                                                            <FaCheckCircle className="text-lg drop-shadow-sm" />
                                                            <span className="text-xs font-black uppercase tracking-widest">TOTAL MARKS: {activeSyllabus.total_marks}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3"><FaStar className="text-slate-400"/> Core Curriculum Outline</h2>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mb-12">
                                            {activeSyllabus.topics && activeSyllabus.topics.map((topic, idx) => (
                                                <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 flex items-start gap-4">
                                                    <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-600 shrink-0 mt-0.5">{iconMap[topic.icon] || <FaBook />}</div>
                                                    <div>
                                                        <h3 className="font-bold text-slate-800 text-sm capitalize">{topic.title}</h3>
                                                        {topic.description && <p className="text-xs text-slate-500 mt-1 leading-relaxed">{topic.description}</p>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3"><FaTrophy className="text-slate-400"/> Examination Structure</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            {activeSyllabus.exams && activeSyllabus.exams.map((examCat, index) => (
                                                <div key={index} className="bg-white rounded-[1.5rem] shadow-sm border border-slate-200 relative overflow-hidden flex flex-col">
                                                    <div className="absolute left-0 top-0 bottom-0 w-2 bg-slate-800"></div>
                                                    <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center ml-2">
                                                        <div>
                                                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block mb-1">Testing Phase</span>
                                                            <h3 className="font-black text-slate-900 text-xl tracking-tight capitalize">{examCat.category}</h3>
                                                        </div>
                                                        <div className="font-bold text-slate-600 text-xs bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm flex items-center gap-2 uppercase tracking-widest">
                                                            <FaClock className="text-slate-400" /> {examCat.total_time}
                                                        </div>
                                                    </div>
                                                    <div className="p-6 ml-2 space-y-3">
                                                        {examCat.subjects && examCat.subjects.map((sub, subIdx) => (
                                                            <div key={subIdx} className="flex flex-col p-4 bg-white rounded-xl border border-slate-100 shadow-sm">
                                                                <div className="flex justify-between items-center">
                                                                    <span className="font-bold text-slate-800">{sub.name}</span>
                                                                    <span className="font-black text-slate-900 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">{sub.marks} <span className="text-[10px] uppercase text-slate-400 ml-1">Marks</span></span>
                                                                </div>
                                                                {sub.description && (
                                                                    <div className="mt-3 text-sm text-slate-600 border-t border-slate-50 pt-2">
                                                                        {sub.description}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    // =========================================================
                                    // VIEW 3: DEDICATED VIEW FOR ALL OTHER STREAMS
                                    // (Dance, Music, Drama, etc. No Univ affiliations shown)
                                    // =========================================================
                                    <div className="max-w-4xl mx-auto">
                                        <div className="mb-6 border-b border-slate-200 pb-4 flex justify-between items-center">
                                            <span className={`${paTheme.pillBg} ${paTheme.pillText} px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest`}>
                                                {getStreamName(activeSyllabus)} Performing Arts Stream
                                            </span>
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                                National Board Syllabus
                                            </span>
                                        </div>

                                        {/* Performing Arts Styled Header */}
                                        <div className={`bg-gradient-to-r ${paTheme.headerBg} rounded-[2rem] p-8 md:p-10 text-white shadow-xl mb-10 relative overflow-hidden border border-slate-800`}>
                                            <div className="relative z-10">
                                                <div className="flex flex-wrap gap-2.5 mb-5">
                                                    <span className={`px-3.5 py-1.5 ${paTheme.badgeBg} ${paTheme.badgeText} border ${paTheme.badgeBorder} rounded-lg text-xs font-black tracking-widest uppercase`}>
                                                        {getStreamName(activeSyllabus)} CURRICULUM
                                                    </span>
                                                    {activeSyllabus.target_age && (
                                                        <span className="px-3.5 py-1.5 bg-white/10 text-white/90 border border-white/20 rounded-lg text-xs font-bold uppercase tracking-wider">
                                                            Age Group: {activeSyllabus.target_age}
                                                        </span>
                                                    )}
                                                </div>

                                                <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-4 text-white">
                                                    {activeSyllabus.meta?.display_title || activeSyllabus.course_name}
                                                </h1>

                                                <p className="text-slate-300 text-base md:text-lg leading-relaxed max-w-3xl mb-6 font-normal">
                                                    {activeSyllabus.description || "Comprehensive syllabus encompassing technical repertoire, rhythmic understanding, improvisation, and stage presentation."}
                                                </p>

                                                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-xl ${paTheme.badgeBg} border ${paTheme.badgeBorder} flex items-center justify-center ${paTheme.badgeText} text-lg`}>
                                                            {getStreamName(activeSyllabus).toLowerCase() === 'music' ? <FaMusic /> :
                                                             getStreamName(activeSyllabus).toLowerCase() === 'dance' ? <FaTheaterMasks /> :
                                                             <FaMicrophone />}
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Standard Framework</p>
                                                            <p className="text-sm font-bold text-white uppercase tracking-wide">CFAC Performing Arts Division</p>
                                                        </div>
                                                    </div>

                                                    <div className="px-5 py-2.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center gap-2">
                                                        <FaCheckCircle className="text-emerald-400" />
                                                        <span className="text-xs font-black uppercase tracking-widest">
                                                            Total Marks: {activeSyllabus.total_marks || '100'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Performance & Theoretical Modules */}
                                        <div className="mb-10">
                                            <div className="flex items-center justify-between mb-6">
                                                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                                                    <FaBookOpen className={paTheme.iconText}/> Repertoire & Module Content
                                                </h2>
                                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                                                    {activeSyllabus.topics?.length || 0} Modules
                                                </span>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {activeSyllabus.topics && activeSyllabus.topics.map((topic, idx) => (
                                                    <div key={idx} className={`bg-white p-5 rounded-2xl border border-slate-200 shadow-sm transition-all ${paTheme.hoverBorder}`}>
                                                        <div className="flex items-start gap-4">
                                                            <div className={`w-10 h-10 ${paTheme.iconBg} ${paTheme.iconText} border ${paTheme.iconBorder} rounded-xl flex items-center justify-center shrink-0 mt-1 font-bold`}>
                                                                {idx + 1}
                                                            </div>
                                                            <div className="flex-1">
                                                                <h3 className="font-bold text-slate-900 text-base leading-snug">{topic.title}</h3>
                                                                {topic.description ? (
                                                                    <p className="text-sm text-slate-600 mt-2 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                                                                        {topic.description}
                                                                    </p>
                                                                ) : (
                                                                    <p className="text-xs text-slate-400 italic mt-1">Core performance module component.</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Practical & Theory Assessment Breakdown */}
                                        <div>
                                            <div className="flex items-center justify-between mb-6">
                                                <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                                                    <FaTrophy className="text-amber-500"/> Examination & Practical Assessment
                                                </h2>
                                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Annual Evaluation</span>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                {activeSyllabus.exams && activeSyllabus.exams.map((examCat, index) => (
                                                    <div key={index} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                                                        <div className={`p-5 bg-gradient-to-r ${paTheme.examHeaderBg} text-white flex justify-between items-center`}>
                                                            <div>
                                                                <span className={`text-[10px] font-black uppercase tracking-widest ${paTheme.examHeaderText} block`}>Assessment Stage</span>
                                                                <h3 className="font-bold text-lg text-white capitalize">{examCat.category}</h3>
                                                            </div>
                                                            <div className="text-xs font-bold bg-white/10 px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-2">
                                                                <FaClock className="text-slate-300"/> {examCat.total_time}
                                                            </div>
                                                        </div>

                                                        <div className="p-5 space-y-3">
                                                            {examCat.subjects && examCat.subjects.map((sub, subIdx) => (
                                                                <div key={subIdx} className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                                                    <div className="flex justify-between items-center">
                                                                        <span className="font-bold text-slate-800 text-sm">{sub.name}</span>
                                                                        <span className={`font-black text-xs ${paTheme.markBg} ${paTheme.markText} border ${paTheme.markBorder} px-3 py-1 rounded-md`}>
                                                                            {sub.marks} Marks
                                                                        </span>
                                                                    </div>
                                                                    {sub.description && (
                                                                        <p className="text-xs text-slate-600 mt-2 pt-2 border-t border-slate-200 leading-relaxed">
                                                                            {sub.description}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                )}
            </div>
        </div>
    );
}