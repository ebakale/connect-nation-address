import { jsPDF } from 'jspdf';

// Draws a business model canvas on one landscape A4 page, in the usual layout:
// partners | activities over resources | value | relationships over channels |
// segments, with costs and revenue along the bottom.

export interface CanvasBox {
  title: string;
  items: string[];
}

export interface BusinessCanvas {
  title: string;
  subtitle: string;
  footer: string;
  partners: CanvasBox;
  activities: CanvasBox;
  resources: CanvasBox;
  value: CanvasBox;
  relationships: CanvasBox;
  channels: CanvasBox;
  segments: CanvasBox;
  costs: CanvasBox;
  revenue: CanvasBox;
}

const MARGIN = 8;
const TOP = 26;
const HEADER = 7;

export function buildCanvasPdf(canvas: BusinessCanvas): jsPDF {
  const pdf = new jsPDF('landscape', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  pdf.setTextColor('#1d4ed8');
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text(canvas.title, pageWidth / 2, 13, { align: 'center' });
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.text(canvas.subtitle, pageWidth / 2, 20, { align: 'center' });

  const column = (pageWidth - MARGIN * 2) / 5;
  const bottomHeight = 41;
  const topHeight = pageHeight - TOP - bottomHeight - 11;
  const half = topHeight / 2;

  const boxes: [CanvasBox, number, number, number, number][] = [
    [canvas.partners, 0, 0, column, topHeight],
    [canvas.activities, column, 0, column, half],
    [canvas.resources, column, half, column, half],
    [canvas.value, column * 2, 0, column, topHeight],
    [canvas.relationships, column * 3, 0, column, half],
    [canvas.channels, column * 3, half, column, half],
    [canvas.segments, column * 4, 0, column, topHeight],
    [canvas.costs, 0, topHeight, column * 2.5, bottomHeight],
    [canvas.revenue, column * 2.5, topHeight, column * 2.5, bottomHeight],
  ];

  const wrap = (items: string[], width: number, size: number) => {
    pdf.setFontSize(size);
    return items.map((item) => pdf.splitTextToSize(item, width - 7) as string[]);
  };
  const lineHeight = (size: number) => size * 0.42;
  const textHeight = (items: string[][], size: number) =>
    items.reduce((sum, lines) => sum + lines.length * lineHeight(size) + 1.3, 0);

  // One text size for every box: the largest at which nothing is cut off
  let size = 9;
  pdf.setFont('helvetica', 'normal');
  while (
    size > 6 &&
    boxes.some(([box, , , w, h]) => textHeight(wrap(box.items, w, size), size) > h - HEADER - 4)
  ) {
    size -= 0.25;
  }

  boxes.forEach(([box, dx, dy, w, h]) => {
    const x = MARGIN + dx;
    const y = TOP + dy;
    pdf.setFillColor('#1d4ed8');
    pdf.rect(x, y, w, HEADER, 'F');
    pdf.setDrawColor('#1d4ed8');
    pdf.setLineWidth(0.4);
    pdf.rect(x, y, w, h);
    pdf.setTextColor('#ffffff');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text(box.title, x + 2, y + 4.8);

    pdf.setTextColor('#1f2937');
    pdf.setFont('helvetica', 'normal');
    let textY = y + HEADER + 4.5;
    wrap(box.items, w, size).forEach((lines) => {
      pdf.text('•', x + 2, textY);
      lines.forEach((line) => {
        pdf.text(line, x + 5, textY);
        textY += lineHeight(size);
      });
      textY += 1.3;
    });
  });

  pdf.setFontSize(7.5);
  pdf.setTextColor('#4b5563');
  pdf.text(canvas.footer, pageWidth / 2, pageHeight - 5, { align: 'center' });
  return pdf;
}
