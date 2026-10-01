import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export async function exportSchoolLedgerToExcel(ledgerData, school) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "CFAC FinCore ERP";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Statement of Accounts", {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: 'landscape' }
  });

  const brandPrimary = "4F46E5"; 
  const bgLight = "F8FAFC"; 
  const borderGray = "E2E8F0"; 
  const textDark = "0F172A"; 
  const textMuted = "64748B"; 

  // 1. BRANDING & HEADER BLOCK
  sheet.mergeCells("B2:G2");
  const titleCell = sheet.getCell("B2");
  titleCell.value = "CONTEMPORARY FOUNDATION FOR ART AND CRAFT";
  titleCell.font = { name: "Helvetica", size: 14, bold: true, color: { argb: textDark } };
  titleCell.alignment = { horizontal: "left", vertical: "middle" };

  sheet.mergeCells("B3:G3");
  const subTitleCell = sheet.getCell("B3");
  subTitleCell.value = "STATEMENT OF ACCOUNTS";
  subTitleCell.font = { name: "Helvetica", size: 10, bold: true, color: { argb: brandPrimary } };
  subTitleCell.alignment = { horizontal: "left", vertical: "middle" };

  sheet.mergeCells("B4:G4");
  const periodCell = sheet.getCell("B4");
  periodCell.value = `Generated For: ${school.name} (${school.code}) - ${new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`;
  periodCell.font = { name: "Helvetica", size: 9, italic: true, color: { argb: textMuted } };
  periodCell.alignment = { horizontal: "left", vertical: "middle" };

  // 2. ACCOUNT IDENTITY & SUMMARY DASHBOARD
  const summaryRowStart = 6;
  
  sheet.getCell(`B${summaryRowStart}`).value = "REGISTERED LEDGER IDENTITY:";
  sheet.getCell(`B${summaryRowStart}`).font = { name: "Helvetica", size: 8, bold: true, color: { argb: textMuted } };
  
  sheet.getCell(`C${summaryRowStart}`).value = `${ledgerData.account_code} - ${school.name}`;
  sheet.getCell(`C${summaryRowStart}`).font = { name: "Helvetica", size: 11, bold: true, color: { argb: textDark } };
  sheet.mergeCells(`C${summaryRowStart}:G${summaryRowStart}`);

  sheet.getCell(`C${summaryRowStart + 1}`).value = `Sundry Debtors / ${ledgerData.fee_category}`;
  sheet.getCell(`C${summaryRowStart + 1}`).font = { name: "Helvetica", size: 9, color: { argb: textMuted } };
  sheet.mergeCells(`C${summaryRowStart + 1}:G${summaryRowStart + 1}`);

  const metricRow = summaryRowStart + 3;
  sheet.getCell(`B${metricRow}`).value = "Opening Balance:";
  sheet.getCell(`C${metricRow}`).value = ledgerData.summary.opening_balance;
  
  sheet.getCell(`D${metricRow}`).value = "Total Billed (Dr):";
  sheet.getCell(`E${metricRow}`).value = ledgerData.summary.total_billed;

  sheet.getCell(`F${metricRow}`).value = "Total Paid (Cr):";
  sheet.getCell(`G${metricRow}`).value = ledgerData.summary.total_paid;

  sheet.getCell(`B${metricRow + 1}`).value = "Outstanding Balance:";
  sheet.getCell(`C${metricRow + 1}`).value = ledgerData.summary.current_balance;

  [metricRow, metricRow + 1].forEach(r => {
    sheet.getRow(r).font = { name: "Helvetica", size: 10, bold: true, color: { argb: textDark } };
    sheet.getCell(`B${r}`).font = { name: "Helvetica", size: 9, color: { argb: textMuted } };
    sheet.getCell(`D${r}`).font = { name: "Helvetica", size: 9, color: { argb: textMuted } };
    sheet.getCell(`F${r}`).font = { name: "Helvetica", size: 9, color: { argb: textMuted } };
    [3, 5, 7].forEach(c => sheet.getRow(r).getCell(c).numFmt = '#,##0.00');
  });

  // 3. TABLE HEADERS
  const headerRowNumber = metricRow + 3;
  const headerRow = sheet.getRow(headerRowNumber);
  headerRow.values = ["", "Date", "Voucher Ref", "Particulars", "Billed (₹)", "Paid (₹)", "Balance (₹)"];
  headerRow.height = 25;

  headerRow.eachCell((cell, colNumber) => {
    if (colNumber > 1) {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgLight } };
      cell.font = { name: "Helvetica", size: 9, bold: true, color: { argb: textMuted } };
      cell.alignment = { horizontal: colNumber >= 5 ? "right" : "left", vertical: "middle" };
      cell.border = { top: { style: "thin", color: { argb: borderGray } }, bottom: { style: "thin", color: { argb: borderGray } } };
    }
  });

  // 4. DATA ROWS
  let currentRowNum = headerRowNumber + 1;

  ledgerData.statement.forEach((row) => {
    const parts = row.particulars.split(' ||| ');
    const mainLabel = parts[0];
    const customMemo = parts.length > 1 ? `\nNote: ${parts[1]}` : "";
    const combinedParticulars = `${mainLabel}${customMemo}`;
    const isOpeningRow = row.id === 'opn-bal';

    const dataRow = sheet.getRow(currentRowNum);
    dataRow.values = [
      "", 
      isOpeningRow ? "—" : new Date(row.date).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }),
      row.ref,
      combinedParticulars,
      row.debit > 0 ? row.debit : "",
      row.credit > 0 ? row.credit : "",
      `${row.balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })} ${row.balance_type}`,
    ];

    dataRow.font = { name: "Helvetica", size: 9, color: { argb: textDark } };
    dataRow.height = customMemo ? 35 : 20;

    dataRow.getCell(2).alignment = { horizontal: "left", vertical: "top" };
    dataRow.getCell(3).alignment = { horizontal: "left", vertical: "top" };
    dataRow.getCell(4).alignment = { horizontal: "left", vertical: "top", wrapText: true };
    if (isOpeningRow) dataRow.getCell(4).font = { name: "Helvetica", size: 9, bold: true, italic: true };

    [5, 6].forEach((colIdx) => {
      const cell = dataRow.getCell(colIdx);
      cell.alignment = { horizontal: "right", vertical: "top" };
      if (typeof cell.value === "number") cell.numFmt = "#,##0.00";
    });

    dataRow.getCell(7).alignment = { horizontal: "right", vertical: "top" };
    dataRow.getCell(7).font = { name: "Helvetica", size: 9, bold: true, color: { argb: textDark } };

    dataRow.eachCell((cell, colNumber) => {
      if (colNumber > 1) cell.border = { bottom: { style: "thin", color: { argb: borderGray } } };
    });

    currentRowNum++;
  });

  // 5. COLUMN WIDTHS & FOOTER
  sheet.columns = [
    { width: 3 },  { width: 14 }, { width: 22 }, { width: 55 }, { width: 16 }, { width: 16 }, { width: 18 }
  ];

  const footerRow = sheet.getRow(currentRowNum + 2);
  footerRow.getCell(2).value = "System Generated Statement • CFAC FinCore ERP";
  footerRow.getCell(2).font = { name: "Helvetica", size: 8, italic: true, color: { argb: textMuted } };
  sheet.mergeCells(`B${currentRowNum + 2}:G${currentRowNum + 2}`);

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  saveAs(blob, `Statement_of_Accounts_${school.code}.xlsx`);
}