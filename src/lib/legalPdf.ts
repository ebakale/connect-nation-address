import { jsPDF } from 'jspdf';

// Lays out the draft legal texts (decree, contract) as A4 PDFs: the components
// hold the words, this file holds page breaks, headings, tables and the footer.

export type LegalBlock =
  | { kind: 'heading'; text: string }
  | { kind: 'article'; title: string; paragraphs?: string[]; items?: string[]; after?: string[] }
  | { kind: 'text'; text: string; bold?: boolean }
  | { kind: 'list'; items: string[] }
  | { kind: 'table'; columns: string[]; widths: number[]; rows: string[][] }
  | { kind: 'signatures'; people: { role: string; body: string }[] }
  | { kind: 'pageBreak' };

export interface LegalDocument {
  title: string[];
  /** Printed under the title and in the footer of every page */
  draftNote: string;
  footer: string;
  blocks: LegalBlock[];
}

const MARGIN = 22;
const TOP = 22;
const BOTTOM = 24;
const LINE = 5.2;
const CELL_LINE = 4.2;

// Keeps "5 %" and short bracketed values such as "[60 días]" on one line
const unbroken = (text: string) =>
  text.replace(/ %/g, '\u00a0%').replace(/\[[^\]]{1,18}\]/g, (value) => value.replace(/ /g, '\u00a0'));

export function buildLegalPdf({ title, draftNote, footer, blocks }: LegalDocument): jsPDF {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const width = pageWidth - MARGIN * 2;
  let y = TOP;

  const room = (needed: number) => {
    if (y + needed > pageHeight - BOTTOM) {
      doc.addPage();
      y = TOP;
    }
  };

  const font = (size: number, bold = false) => {
    doc.setFontSize(size);
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
  };

  const paragraph = (text: string, { size = 10.5, bold = false, indent = 0, gap = 2 } = {}) => {
    font(size, bold);
    const lines: string[] = doc.splitTextToSize(unbroken(text), width - indent);
    lines.forEach((line, i) => {
      // Keeps the first two lines of a paragraph on the same page
      room(i === 0 && lines.length > 1 ? LINE * 2 : LINE);
      doc.text(line, MARGIN + indent, y);
      y += LINE;
    });
    y += gap;
  };

  // "a) text" and "1. text" hang from their marker
  const listItem = (item: string) => {
    const [, marker, text] = item.match(/^(\S+[).]) ([\s\S]*)$/) ?? [null, '•', item];
    font(10.5);
    const lines: string[] = doc.splitTextToSize(unbroken(text), width - 13);
    room(lines.length > 1 ? LINE * 2 : LINE);
    doc.text(marker, MARGIN + 5, y);
    lines.forEach((line) => {
      room(LINE);
      doc.text(line, MARGIN + 13, y);
      y += LINE;
    });
    y += 1;
  };

  const table = (columns: string[], widths: number[], rows: string[][]) => {
    const total = widths.reduce((sum, w) => sum + w, 0);
    const mm = widths.map((w) => (w / total) * width);
    const drawRow = (cells: string[], header: boolean) => {
      font(8.5, header);
      const wrapped = cells.map((cell, i) => doc.splitTextToSize(unbroken(cell), mm[i] - 4) as string[]);
      const height = Math.max(...wrapped.map((lines) => lines.length)) * CELL_LINE + 3;
      if (y + height > pageHeight - BOTTOM) {
        doc.addPage();
        y = TOP;
        if (!header) drawRow(columns, true);
        font(8.5, header);
      }
      let x = MARGIN;
      wrapped.forEach((lines, i) => {
        doc.setDrawColor(150);
        doc.setFillColor(235, 238, 243);
        doc.rect(x, y, mm[i], height, header ? 'FD' : 'S');
        lines.forEach((line, n) => doc.text(line, x + 2, y + 4.2 + n * CELL_LINE));
        x += mm[i];
      });
      y += height;
    };
    room(24);
    drawRow(columns, true);
    rows.forEach((row) => drawRow(row, false));
    y += 7;
  };

  const signatures = (people: { role: string; body: string }[]) => {
    const columnWidth = width / 2 - 6;
    for (let i = 0; i < people.length; i += 2) {
      room(42);
      y += 20;
      let used = 0;
      people.slice(i, i + 2).forEach(({ role, body }, n) => {
        const x = MARGIN + n * (columnWidth + 12);
        doc.setDrawColor(60);
        doc.line(x, y, x + columnWidth, y);
        font(9.5, true);
        const roleLines: string[] = doc.splitTextToSize(role, columnWidth);
        doc.text(roleLines, x, y + 5);
        font(9.5);
        const bodyLines: string[] = doc.splitTextToSize(body, columnWidth);
        doc.text(bodyLines, x, y + 5 + roleLines.length * 4.6);
        used = Math.max(used, 5 + (roleLines.length + bodyLines.length) * 4.6);
      });
      y += used;
    }
  };

  title.forEach((line, i) => {
    font(i === 0 ? 15 : 12.5, true);
    const lines: string[] = doc.splitTextToSize(line, width);
    doc.text(lines, pageWidth / 2, y, { align: 'center' });
    y += lines.length * 6.5;
  });
  y += 2;
  font(9);
  const note: string[] = doc.splitTextToSize(draftNote, width - 8);
  doc.setDrawColor(150);
  doc.rect(MARGIN, y, width, note.length * 4.4 + 5);
  doc.text(note, MARGIN + 4, y + 5.5);
  y += note.length * 4.4 + 14;

  for (const block of blocks) {
    switch (block.kind) {
      case 'heading':
        room(LINE * 6);
        y += 3;
        paragraph(block.text, { size: 12, bold: true, gap: 3 });
        break;
      case 'article':
        room(LINE * 4);
        paragraph(block.title, { bold: true, gap: 0.5 });
        block.paragraphs?.forEach((text) => paragraph(text));
        block.items?.forEach(listItem);
        block.after?.forEach((text) => paragraph(text));
        y += 2.5;
        break;
      case 'text':
        paragraph(block.text, { bold: block.bold });
        break;
      case 'list':
        block.items.forEach(listItem);
        y += 2.5;
        break;
      case 'table':
        table(block.columns, block.widths, block.rows);
        break;
      case 'signatures':
        signatures(block.people);
        break;
      case 'pageBreak':
        doc.addPage();
        y = TOP;
        break;
    }
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    font(8);
    doc.setTextColor(95);
    doc.text(footer, MARGIN, pageHeight - 12);
    doc.text(`Página ${page} de ${pages}`, pageWidth - MARGIN, pageHeight - 12, { align: 'right' });
    doc.setTextColor(0);
  }
  return doc;
}
