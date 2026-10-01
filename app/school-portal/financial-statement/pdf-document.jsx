import React from "react";
import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer";

// REGISTER EXTERNAL FONTS TO BYPASS TURBOPACK'S STANDARD FONT BUNDLING FAILURES
Font.register({
  family: "Roboto",
  fonts: [
    { 
      src: "https://cdn.jsdelivr.net/npm/roboto-font@0.1.0/fonts/Roboto/roboto-regular-webfont.ttf", 
      fontWeight: "normal" 
    },
    { 
      src: "https://cdn.jsdelivr.net/npm/roboto-font@0.1.0/fonts/Roboto/roboto-bold-webfont.ttf", 
      fontWeight: "bold" 
    }
  ]
});

const styles = StyleSheet.create({
  page: {
    paddingTop: 35,
    paddingBottom: 65, 
    paddingHorizontal: 30,
    fontFamily: "Roboto",
    backgroundColor: "#ffffff",
  },
  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingBottom: 15,
    marginBottom: 15,
  },
  logoBadge: {
    backgroundColor: "#0f172a",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 4,
  },
  logoText: {
    color: "#ffffff",
    fontFamily: "Roboto",
    fontWeight: "bold",
    fontSize: 16,
    letterSpacing: 2,
  },
  headerRight: {
    alignItems: "flex-end",
  },
  orgTitle: {
    fontSize: 13,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#0f172a",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reportTitle: {
    fontSize: 10,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#4f46e5",
    marginTop: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  periodBox: {
    backgroundColor: "#f8fafc",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  periodText: {
    fontSize: 8,
    color: "#475569",
    fontFamily: "Roboto",
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  summarySection: {
    backgroundColor: "#f8fafc",
    padding: 12,
    borderRadius: 6,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  accountIdentity: {
    marginBottom: 12,
  },
  accountLabel: {
    fontSize: 7,
    color: "#64748b",
    fontFamily: "Roboto",
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  accountName: {
    fontSize: 12,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#0f172a",
    marginTop: 3,
  },
  accountCategory: {
    fontSize: 8,
    fontFamily: "Roboto",
    color: "#64748b",
    marginTop: 2,
  },
  summaryGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#ffffff",
    padding: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  summaryCardHighlight: {
    flex: 1,
    backgroundColor: "#eef2ff",
    padding: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#c7d2fe",
  },
  summaryCardTitle: {
    fontSize: 7,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  summaryCardTitleHighlight: {
    fontSize: 7,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#4f46e5",
    textTransform: "uppercase",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  summaryCardValue: {
    fontSize: 11,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#0f172a",
  },
  summaryCardValueHighlight: {
    fontSize: 11,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#4338ca",
  },
  suffix: {
    fontSize: 7,
    fontFamily: "Roboto",
    color: "#64748b",
  },
  table: {
    width: "100%",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderBottomWidth: 1,
    borderBottomColor: "#cbd5e1",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tableHeaderCell: {
    fontSize: 7.5,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#334155",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f8fafc",
    paddingVertical: 10, 
    paddingHorizontal: 4,
  },
  tableRowOpening: {
    backgroundColor: "#f8fafc",
  },
  tableCell: {
    fontSize: 8.5,
    fontFamily: "Roboto",
    color: "#334155",
    lineHeight: 1.4,
  },
  tableCellMono: {
    fontSize: 8.5,
    fontFamily: "Roboto",
    color: "#475569",
    lineHeight: 1.4,
  },
  particularsMain: {
    fontSize: 8.5,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 3,
    lineHeight: 1.3,
  },
  particularsNote: {
    fontSize: 7.5,
    fontFamily: "Roboto",
    color: "#64748b", 
    lineHeight: 1.4,
  },
  colDate: { width: "11%" },
  colRef: { width: "18%", paddingRight: 10 }, 
  colPart: { width: "37%", paddingRight: 12 }, 
  colDr: { width: "11%", textAlign: "right" },
  colCr: { width: "11%", textAlign: "right" },
  colBal: { width: "12%", textAlign: "right" },
  footer: {
    position: "absolute",
    bottom: 25,
    left: 30,
    right: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 10,
  },
  footerBranding: {
    flexDirection: "row",
    alignItems: "center",
  },
  footerText: {
    fontSize: 7.5,
    fontFamily: "Roboto",
    fontWeight: "bold",
    color: "#475569",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  footerTextLight: {
    fontSize: 7.5,
    fontFamily: "Roboto",
    color: "#94a3b8",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});

export const SchoolLedgerPDF = ({ ledgerData, school }) => {
  const isCredit = ledgerData.summary.current_status.includes('Cr') || ledgerData.summary.current_status.includes('Advance');

  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        
        {/* BRANDING & HEADER */}
        <View style={styles.headerContainer} fixed>
          <View style={styles.logoBadge}>
             <Text style={styles.logoText}>CFAC</Text>
          </View>
          
          <View style={styles.headerRight}>
            <Text style={styles.orgTitle}>Contemporary Foundation For Art and Craft</Text>
            <Text style={styles.reportTitle}>Statement of Accounts</Text>
            <View style={styles.periodBox}>
              <Text style={styles.periodText}>
                {school.name} ({school.code})
              </Text>
            </View>
          </View>
        </View>

        {/* SUMMARY DASHBOARD */}
        <View style={styles.summarySection}>
          <View style={styles.accountIdentity}>
            <Text style={styles.accountLabel}>Registered Ledger Identity</Text>
            <Text style={styles.accountName}>{ledgerData.account_code} - {school.name}</Text>
            <Text style={styles.accountCategory}>Sundry Debtors / {ledgerData.fee_category}</Text>
          </View>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Opening Balance</Text>
              <Text style={styles.summaryCardValue}>
                {ledgerData.summary.opening_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Total Billed (Dr)</Text>
              <Text style={styles.summaryCardValue}>
                {ledgerData.summary.total_billed.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Total Paid (Cr)</Text>
              <Text style={styles.summaryCardValue}>
                {ledgerData.summary.total_paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Text>
            </View>
            <View style={styles.summaryCardHighlight}>
              <Text style={styles.summaryCardTitleHighlight}>Outstanding Balance</Text>
              <Text style={styles.summaryCardValueHighlight}>
                {ledgerData.summary.current_balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} <Text style={styles.suffix}>{isCredit ? 'Cr (Advance)' : 'Dr (Due)'}</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* DATA GRID */}
        <View style={styles.table}>
          <View style={styles.tableHeader} fixed>
            <Text style={[styles.tableHeaderCell, styles.colDate]}>Date</Text>
            <Text style={[styles.tableHeaderCell, styles.colRef]}>Voucher Ref</Text>
            <Text style={[styles.tableHeaderCell, styles.colPart]}>Particulars</Text>
            <Text style={[styles.tableHeaderCell, styles.colDr]}>Billed (Rs)</Text>
            <Text style={[styles.tableHeaderCell, styles.colCr]}>Paid (Rs)</Text>
            <Text style={[styles.tableHeaderCell, styles.colBal]}>Balance</Text>
          </View>

          {ledgerData.statement.map((row, idx) => {
            const parts = row.particulars.split(' ||| ');
            const mainLabel = parts[0];
            const customMemo = parts.length > 1 ? parts[1] : null;
            const isOpening = row.id === 'opn-bal';

            return (
              <View key={idx} style={[styles.tableRow, isOpening && styles.tableRowOpening]}>
                <Text style={[styles.tableCell, styles.colDate]}>
                  {isOpening ? "—" : new Date(row.date).toLocaleDateString('en-IN')}
                </Text>
                <Text style={[styles.tableCellMono, styles.colRef]}>{row.ref}</Text>
                
                <View style={styles.colPart}>
                  <Text style={styles.particularsMain}>{mainLabel}</Text>
                  {customMemo && <Text style={styles.particularsNote}>Note: {customMemo}</Text>}
                </View>
                
                <Text style={[styles.tableCellMono, styles.colDr]}>
                  {row.debit > 0 ? row.debit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ""}
                </Text>
                <Text style={[styles.tableCellMono, styles.colCr]}>
                  {row.credit > 0 ? row.credit.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : ""}
                </Text>
                <Text style={[styles.tableCellMono, { ...styles.colBal, fontFamily: "Roboto", fontWeight: "bold", color: "#0f172a" }]}>
                  {row.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} <Text style={styles.suffix}>{row.balance_type}</Text>
                </Text>
              </View>
            );
          })}
        </View>

        {/* PROFESSIONAL FOOTER */}
        <View style={styles.footer} fixed>
          <View style={styles.footerBranding}>
            <Text style={styles.footerText}>CFAC FinCore  <Text style={styles.footerTextLight}>•  System Generated Statement</Text></Text>
          </View>
          <Text style={styles.footerTextLight} render={({ pageNumber, totalPages }) => (
            `Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}  |  Page ${pageNumber} of ${totalPages}`
          )} />
        </View>

      </Page>
    </Document>
  );
};