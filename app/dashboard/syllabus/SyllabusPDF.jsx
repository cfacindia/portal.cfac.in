"use client";
import React from 'react';
import { Document, Page, Text, View, StyleSheet, Image as PDFImage, Svg, Path, PDFDownloadLink, Font } from '@react-pdf/renderer';
import { FaFilePdf } from 'react-icons/fa';

// ============================================================================
// THE ULTIMATE FONT INTERCEPTION FIX (FOR TURBOPACK & PRODUCTION SAFETY)
// By explicitly registering 'Helvetica' and 'Times-Roman' to a remote URL, 
// we prevent the PDF engine from crashing when it searches for local files.
// ============================================================================
const remoteFonts = [
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-regular-webfont.ttf', fontWeight: 'normal' },
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-bold-webfont.ttf', fontWeight: 'bold' },
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-black-webfont.ttf', fontWeight: 'extrabold' },
    { src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-black-webfont.ttf', fontWeight: 'heavy' }
];

Font.register({ family: 'Helvetica', fonts: remoteFonts });
Font.register({ family: 'Times-Roman', fonts: remoteFonts });
Font.register({ family: 'Roboto', fonts: remoteFonts });


const pdfStyles = StyleSheet.create({
    page: { backgroundColor: '#FFFFFF', fontFamily: 'Helvetica', paddingTop: 0, paddingBottom: 80 },
    hero: { backgroundColor: '#922B21', padding: 36, paddingBottom: 44 },
    heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 24 },
    heroMain: { flexDirection: 'row', justifyContent: 'space-between' },
    heroTopText: { color: 'rgba(255,255,255,0.8)', fontSize: 7, letterSpacing: 0.5, textTransform: 'uppercase', fontWeight: 'bold' },
    titleContainer: { flex: 1, paddingRight: 20 },
    badge: { backgroundColor: '#D4A017', color: '#1a1a1a', fontSize: 8, padding: '6 12', borderRadius: 3, alignSelf: 'flex-start', marginBottom: 16, textTransform: 'uppercase', fontWeight: 'extrabold', letterSpacing: 1.5 },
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

export default function PDFExportButton({ activeSyllabus }) {
    if (!activeSyllabus) return null;
    return (
        <PDFDownloadLink
            document={<SyllabusPDFDocument syllabus={activeSyllabus} />}
            fileName={`CFAC_Syllabus_${activeSyllabus.course_name.replace(/\s+/g, "_")}.pdf`}
            className="flex items-center gap-3 px-8 py-4 rounded-xl font-black text-sm uppercase tracking-widest transition-all bg-rose-600 hover:bg-rose-700 text-white shadow-xl shadow-rose-600/20 active:scale-95"
        >
            {({ loading }) => loading ? (
                <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Generating...</>
            ) : (
                <><FaFilePdf className="text-xl" /> Export Brochure</>
            )}
        </PDFDownloadLink>
    );
}