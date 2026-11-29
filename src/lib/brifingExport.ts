import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface BrifingExportRow {
  pozNo: string;
  pozAciklama: string;
  districtData: Record<string, number>;
  adetData: Record<string, number>;
}

export interface BrifingExportOptions {
  districtLabel: string;
  displayMonths: string[];
  rows: BrifingExportRow[];
  colMetrajTotals: Record<string, number>;
  colAdetTotals?: Record<string, number>;
  grandPeriodMetraj: number;
  grandPeriodAdet?: number;
}

// Convert Turkish characters to ASCII safe equivalents for standard jsPDF fonts
function sanitizeForPdf(text: string): string {
  if (!text) return '';
  return text
    .replace(/ğ/g, 'g')
    .replace(/Ğ/g, 'G')
    .replace(/ş/g, 's')
    .replace(/Ş/g, 'S')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ç/g, 'c')
    .replace(/Ç/g, 'C')
    .replace(/ö/g, 'o')
    .replace(/Ö/g, 'O')
    .replace(/ü/g, 'u')
    .replace(/Ü/g, 'U');
}

function getFileSafeName(districtLabel: string, displayMonths: string[]): string {
  const safeDistrict = sanitizeForPdf(districtLabel).replace(/[^a-zA-Z0-9]/g, '_');
  const start = displayMonths[0] ? sanitizeForPdf(displayMonths[0]).replace(/[^a-zA-Z0-9]/g, '_') : 'Baslangic';
  const end = displayMonths[displayMonths.length - 1] ? sanitizeForPdf(displayMonths[displayMonths.length - 1]).replace(/[^a-zA-Z0-9]/g, '_') : 'Bitis';
  return `Brifing_${safeDistrict}_${start}_${end}`;
}

/**
 * Excel (.xlsx) export for the selected period
 */
export function exportBrifingToExcel({
  districtLabel,
  displayMonths,
  rows,
  colMetrajTotals,
  grandPeriodMetraj,
}: BrifingExportOptions) {
  const wb = XLSX.utils.book_new();

  // 1. Report Title and Metadata
  const aoaData: any[][] = [];
  aoaData.push([`${districtLabel.toUpperCase()} BRİFİNG VERİLERİ RAPORU (METRAJ)`]);
  aoaData.push([`Seçili Dönem: ${displayMonths[0] || ''} – ${displayMonths[displayMonths.length - 1] || ''} (${displayMonths.length} Ay Dahil)`]);
  aoaData.push([`Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`]);
  aoaData.push([]); // empty line

  // 2. Header Row
  const headerRow: string[] = ['Poz No', 'Faaliyet / Poz Açıklaması'];
  displayMonths.forEach((m) => {
    headerRow.push(m);
  });
  headerRow.push('Dönem Toplam Metraj');
  aoaData.push(headerRow);

  // 3. Rows
  rows.forEach((row) => {
    const rowPeriodMetraj = displayMonths.reduce((acc, m) => acc + (row.districtData[m] || 0), 0);

    const r: any[] = [row.pozNo || '-', row.pozAciklama];
    displayMonths.forEach((m) => {
      r.push(row.districtData[m] || 0);
    });
    r.push(Math.round(rowPeriodMetraj * 100) / 100);
    aoaData.push(r);
  });

  // 4. Totals Row
  const totalsRow: any[] = ['GENEL TOPLAM', ''];
  displayMonths.forEach((m) => {
    totalsRow.push(Math.round((colMetrajTotals[m] || 0) * 100) / 100);
  });
  totalsRow.push(Math.round(grandPeriodMetraj * 100) / 100);
  aoaData.push(totalsRow);

  const ws = XLSX.utils.aoa_to_sheet(aoaData);

  // Set column widths
  const colWidths: { wch: number }[] = [{ wch: 10 }, { wch: 42 }];
  displayMonths.forEach(() => {
    colWidths.push({ wch: 16 });
  });
  colWidths.push({ wch: 22 });
  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, 'Brifing Raporu');

  const filename = `${getFileSafeName(districtLabel, displayMonths)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * PDF (.pdf) export for the selected period
 */
export function exportBrifingToPDF({
  districtLabel,
  displayMonths,
  rows,
  colMetrajTotals,
  grandPeriodMetraj,
}: BrifingExportOptions) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const periodTitle = `Donem: ${sanitizeForPdf(displayMonths[0] || '')} - ${sanitizeForPdf(displayMonths[displayMonths.length - 1] || '')} (${displayMonths.length} Ay Dahil)`;
  const reportDate = `Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`;

  // Title & Header info
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`${sanitizeForPdf(districtLabel).toUpperCase()} BRIFING VERILERI (METRAJ) RAPORU`, 14, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(periodTitle, 14, 18);
  doc.text(reportDate, 200, 18);

  // Columns for AutoTable
  const headCols: string[] = ['Poz No', 'Poz Aciklamasi'];
  displayMonths.forEach((m) => {
    headCols.push(sanitizeForPdf(m));
  });
  headCols.push('Donem Toplam');

  // Rows data
  const bodyData: any[][] = rows.map((row) => {
    const rowPeriodMetraj = displayMonths.reduce((acc, m) => acc + (row.districtData[m] || 0), 0);

    const r: any[] = [
      row.pozNo || '-',
      sanitizeForPdf(row.pozAciklama),
    ];
    displayMonths.forEach((m) => {
      const mVal = row.districtData[m] || 0;
      r.push(mVal > 0 ? mVal.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '-');
    });
    r.push(rowPeriodMetraj > 0 ? rowPeriodMetraj.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '-');
    return r;
  });

  // Footer data
  const footRow: any[] = ['GENEL TOPLAM', ''];
  displayMonths.forEach((m) => {
    const mTot = colMetrajTotals[m] || 0;
    footRow.push(mTot > 0 ? mTot.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '-');
  });
  footRow.push(grandPeriodMetraj > 0 ? grandPeriodMetraj.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '-');

  // Font size dynamically scales with column count
  const colCount = headCols.length;
  const tableFontSize = colCount > 14 ? 7 : colCount > 10 ? 8 : 9;

  autoTable(doc, {
    head: [headCols],
    body: bodyData,
    foot: [footRow],
    startY: 22,
    theme: 'grid',
    styles: {
      fontSize: tableFontSize,
      cellPadding: 1.5,
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [15, 76, 92],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    footStyles: {
      fillColor: [30, 41, 59],
      textColor: [52, 211, 153],
      fontStyle: 'bold',
      halign: 'right',
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: colCount > 12 ? 45 : 55 },
    },
    didParseCell: (data) => {
      // Numbers align right
      if (data.column.index >= 2) {
        data.cell.styles.halign = 'right';
      }
    },
    margin: { top: 22, left: 10, right: 10, bottom: 10 },
  });

  const filename = `${getFileSafeName(districtLabel, displayMonths)}.pdf`;
  doc.save(filename);
}

export interface BrifingModalExportOptions {
  districtLabel: string;
  coveredMonths: string[];
  stats: { pozNo: string; pozAciklama: string; count: number; meters: number }[];
  totalCount: number;
  totalMeters: number;
}

export function exportBrifingModalToExcel({
  districtLabel,
  coveredMonths,
  stats,
  totalCount,
  totalMeters,
}: BrifingModalExportOptions) {
  const wb = XLSX.utils.book_new();

  const aoaData: any[][] = [];
  aoaData.push([`${districtLabel.toUpperCase()} İŞ EMRİ & METRAJ BRİFİNG RAPORU`]);
  aoaData.push([`Dönem: ${coveredMonths[0] || ''} – ${coveredMonths[coveredMonths.length - 1] || ''} (${coveredMonths.length} Ay Dahil)`]);
  aoaData.push([`Tarih: ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`]);
  aoaData.push([]);

  aoaData.push(['Poz No', 'Faaliyet / Poz Açıklaması', 'Toplam Adet', 'Toplam Metraj']);

  stats.forEach((s) => {
    aoaData.push([s.pozNo || '-', s.pozAciklama, s.count, s.meters]);
  });

  aoaData.push(['GENEL TOPLAM', '', totalCount, totalMeters]);

  const ws = XLSX.utils.aoa_to_sheet(aoaData);
  ws['!cols'] = [{ wch: 12 }, { wch: 48 }, { wch: 16 }, { wch: 18 }];

  XLSX.utils.book_append_sheet(wb, ws, 'Brifing Raporu');
  const filename = `${getFileSafeName(districtLabel, coveredMonths)}_Ozet.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportBrifingModalToPDF({
  districtLabel,
  coveredMonths,
  stats,
  totalCount,
  totalMeters,
}: BrifingModalExportOptions) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const periodTitle = `Donem: ${sanitizeForPdf(coveredMonths[0] || '')} - ${sanitizeForPdf(coveredMonths[coveredMonths.length - 1] || '')} (${coveredMonths.length} Ay Dahil)`;
  const reportDate = `Tarih: ${new Date().toLocaleDateString('tr-TR')}`;

  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(`${sanitizeForPdf(districtLabel).toUpperCase()} BRIFING RAPORU`, 14, 12);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(periodTitle, 14, 18);
  doc.text(reportDate, 150, 18);

  const headCols = ['Poz No', 'Faaliyet / Poz Aciklamasi', 'Toplam Adet', 'Toplam Metraj'];

  const bodyData = stats.map((s) => [
    s.pozNo || '-',
    sanitizeForPdf(s.pozAciklama),
    s.count > 0 ? `${s.count.toLocaleString('tr-TR')} Ad.` : '-',
    s.meters > 0 ? s.meters.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '-',
  ]);

  const footRow = [
    'GENEL TOPLAM',
    '',
    `${totalCount.toLocaleString('tr-TR')} Ad.`,
    totalMeters.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  ];

  autoTable(doc, {
    head: [headCols],
    body: bodyData,
    foot: [footRow],
    startY: 22,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2,
    },
    headStyles: {
      fillColor: [180, 83, 9], // amber-700
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    footStyles: {
      fillColor: [30, 41, 59],
      textColor: [251, 191, 36], // amber-400
      fontStyle: 'bold',
      halign: 'right',
    },
    columnStyles: {
      0: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 95 },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 38, halign: 'right' },
    },
    margin: { top: 22, left: 12, right: 12, bottom: 12 },
  });

  const filename = `${getFileSafeName(districtLabel, coveredMonths)}_Ozet.pdf`;
  doc.save(filename);
}
