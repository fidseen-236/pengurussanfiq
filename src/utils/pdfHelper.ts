import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const createPDF = (title: string, subtitle?: string): jsPDF => {
  const doc = new jsPDF();
  doc.setFontSize(14);
  doc.text(title, 14, 20);
  if (subtitle) {
    doc.setFontSize(10);
    doc.text(subtitle, 14, 28);
  }
  doc.setFontSize(10);
  doc.text(`Dicetak: ${new Date().toLocaleDateString('id-ID')}`, 14, subtitle ? 34 : 28);
  return doc;
};

export const addTable = (doc: jsPDF, head: string[][], body: any[][], startY: number = 40) => {
  (doc as any).autoTable({ head, body, startY, styles: { fontSize: 8 } });
};

export const savePDF = (doc: jsPDF, filename: string) => {
  doc.save(filename);
};
