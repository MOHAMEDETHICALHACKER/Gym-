import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PaymentRecord, sanitizeCsvCell } from './domain';

export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<unknown>>): void {
  const csvLines = [
    headers.map((h) => sanitizeCsvCell(h)).join(','),
    ...rows.map((r) => r.map((cell) => sanitizeCsvCell(cell)).join(',')),
  ];
  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportTableToPdf(
  title: string,
  subtitle: string,
  headers: string[],
  rows: Array<Array<string | number>>,
  filename: string
): void {
  const doc = new jsPDF();
  doc.setFillColor(5, 5, 5);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 212, 0);
  doc.setFontSize(16);
  doc.text('VISHY FITNESS CENTRE', 14, 13);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text('Your Trust Is Our Strength', 14, 20);

  doc.setTextColor(20, 20, 20);
  doc.setFontSize(13);
  doc.text(title, 14, 40);
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(subtitle, 14, 46);

  autoTable(doc, {
    startY: 52,
    head: [headers],
    body: rows,
    headStyles: { fillColor: [17, 17, 17], textColor: [255, 212, 0] },
    styles: { fontSize: 8.5, cellPadding: 3 },
    alternateRowStyles: { fillColor: [245, 245, 245] },
  });

  doc.save(filename);
}

export function downloadPaymentReceiptPdf(payment: PaymentRecord): void {
  const doc = new jsPDF();
  doc.setFillColor(5, 5, 5);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 212, 0);
  doc.setFontSize(18);
  doc.text('VISHY FITNESS CENTRE', 14, 16);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10);
  doc.text('Official Payment Receipt · Your Trust Is Our Strength', 14, 24);

  doc.setTextColor(20, 20, 20);
  doc.setFontSize(12);
  doc.text(`Invoice: ${payment.invoiceNo}`, 14, 48);
  doc.setFontSize(10);
  doc.text(`Date: ${payment.dateKey}`, 140, 48);

  autoTable(doc, {
    startY: 58,
    head: [['Field', 'Details']],
    body: [
      ['Member Name', payment.memberName],
      ['Member ID', payment.memberCode || payment.memberId],
      ['Plan / Package', payment.planName || 'Membership Fee'],
      ['Transaction Type', payment.type],
      ['Payment Method', payment.method],
      ['Reference Number', payment.referenceNo || 'N/A'],
      ['Status', payment.status],
      ['Amount (INR)', `${payment.amount.toLocaleString('en-IN')}`],
      ['Notes', payment.notes || '—'],
    ],
    headStyles: { fillColor: [17, 17, 17], textColor: [255, 212, 0] },
    styles: { fontSize: 10, cellPadding: 4 },
  });

  doc.setFontSize(8.5);
  doc.setTextColor(110, 110, 110);
  doc.text('Computer-generated receipt. Thank you for training with Vishy Fitness Centre.', 14, 185);
  doc.save(`${payment.invoiceNo}.pdf`);
}
