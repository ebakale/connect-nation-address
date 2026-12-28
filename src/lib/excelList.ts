// A list as an Excel workbook with the ConEG logo: title, details, a header that
// stays in view, filters, striped rows, and pages ready to print. Written by hand
// because the xlsx library cannot save colours or pictures.
import { strToU8, zipSync } from 'fflate';
import logoUrl from '@/assets/coneg-logo.png';

const LOGO = { width: 780, height: 250 };
const NAVY = 'FF0A3876';
const GOLD = 'FFD4A443';
const STRIPE = 'FFF1F5FB';
const LINE = 'FFD5DDE8';

export interface ExcelList {
  title: string;
  /** Lines under the title */
  details: string[];
  /** A last line that must not be missed */
  notice: string;
  /** Name of the sheet's tab */
  sheet: string;
  columns: string[];
  rows: (string | Date | null)[][];
  /** Page number at the foot, with &P and &N where the numbers go */
  footer: string;
}

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const DRAWING = 'http://schemas.openxmlformats.org/drawingml/2006';

/** Text for XML, without the control signs Excel refuses to open */
const safe = (text: string) => [...text].filter((c) => c >= ' ' || c === '\n' || c === '\t').join('')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const letter = (column: number) => String.fromCharCode(65 + column);
/** Days since 1900, as Excel counts them */
const serial = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 25569;

// The order of <cellXfs> below
const STYLE = { plain: 0, title: 1, detail: 2, notice: 3, header: 4, text: 5, date: 6, name: 7, rule: 8 };
const styles = () => {
  const font = (size: number, color: string, extra = '') => `<font>${extra}<sz val="${size}"/><color rgb="${color}"/><name val="Calibri"/><family val="2"/></font>`;
  const edge = (side: string, style: string, color: string) => `<${side} style="${style}"><color rgb="${color}"/></${side}>`;
  const xf = (o: { font?: number; fill?: number; border?: number; format?: number; align?: string }) =>
    `<xf numFmtId="${o.format ?? 0}" fontId="${o.font ?? 0}" fillId="${o.fill ?? 0}" borderId="${o.border ?? 0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${o.align ? `<alignment ${o.align}/>` : ''}</xf>`;
  const cell = 'vertical="center" wrapText="1" indent="1" horizontal="left"';
  return `${HEAD}<styleSheet xmlns="${MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>`
    + `<fonts count="6">${font(11, 'FF1F2937')}${font(18, NAVY, '<b/>')}${font(11, 'FF4B5563')}${font(10, 'FF8A5A00', '<b/>')}${font(11, 'FFFFFFFF', '<b/>')}${font(11, 'FF1F2937', '<b/>')}</fonts>`
    + `<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="${NAVY}"/><bgColor indexed="64"/></patternFill></fill></fills>`
    + `<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/>${edge('bottom', 'thin', LINE)}<diagonal/></border><border><left/><right/><top/>${edge('bottom', 'medium', GOLD)}<diagonal/></border></borders>`
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + `<cellXfs count="9">${xf({})}${xf({ font: 1, align: 'vertical="center"' })}${xf({ font: 2, align: 'vertical="top" wrapText="1"' })}${xf({ font: 3, align: 'vertical="center" wrapText="1"' })}`
    + `${xf({ font: 4, fill: 2, align: cell })}${xf({ border: 1, align: cell })}${xf({ border: 1, format: 164, align: 'vertical="center" horizontal="center"' })}${xf({ font: 5, border: 1, align: cell })}${xf({ border: 2 })}</cellXfs>`
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + `<dxfs count="1"><dxf><fill><patternFill patternType="solid"><fgColor rgb="${STRIPE}"/><bgColor rgb="${STRIPE}"/></patternFill></fill></dxf></dxfs></styleSheet>`;
};

/** The files inside the workbook, without the picture */
const parts = (list: ExcelList): Record<string, string> => {
  const last = letter(list.columns.length - 1);
  const widths = list.columns.map((label, i) => list.rows.reduce(
    (most, r) => Math.min(44, Math.max(most, r[i] instanceof Date ? 12 : String(r[i] ?? '').length + 4)), Math.max(14, label.length + 7)));
  const across = widths.reduce((a, b) => a + b, 0);
  const text = (ref: string, value: string, style: number) => `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${safe(value)}</t></is></c>`;
  const linesOf = (value: string, width: number) => Math.max(1, Math.ceil(value.length / width));

  // Logo, title, details, notice, a gap, and then the table
  const top = [
    `<row r="1" ht="54" customHeight="1">${list.columns.map((_, i) => `<c r="${letter(i)}1" s="${STYLE.rule}"/>`).join('')}</row>`,
    `<row r="2" ht="36" customHeight="1">${text('A2', list.title, STYLE.title)}</row>`,
    ...list.details.map((d, i) => `<row r="${i + 3}" ht="${16 * linesOf(d, across)}" customHeight="1">${text(`A${i + 3}`, d, STYLE.detail)}</row>`),
  ];
  const notice = list.details.length + 3;
  top.push(`<row r="${notice}" ht="${6 + 15 * linesOf(list.notice, across)}" customHeight="1">${text(`A${notice}`, list.notice, STYLE.notice)}</row>`);
  const header = notice + 2;
  const end = header + list.rows.length;
  const rows = list.rows.map((cells, n) => {
    const r = header + 1 + n;
    const height = 6 + 16 * Math.max(...cells.map((c, i) => (typeof c === 'string' ? linesOf(c, widths[i] - 3) : 1)));
    return `<row r="${r}" ht="${height}" customHeight="1">${cells.map((c, i) => {
      const ref = `${letter(i)}${r}`;
      if (c instanceof Date) return `<c r="${ref}" s="${STYLE.date}"><v>${serial(c)}</v></c>`;
      const style = i === 0 ? STYLE.name : STYLE.text;
      return c ? text(ref, c, style) : `<c r="${ref}" s="${style}"/>`;
    }).join('')}</row>`;
  });
  const merged = Array.from({ length: notice - 1 }, (_, i) => `<mergeCell ref="A${i + 2}:${last}${i + 2}"/>`);
  const sheetName = safe(list.sheet.replace(/[\\/?*[\]:']/g, ' ').slice(0, 31));
  const inEmu = (pixels: number) => Math.round(pixels * 9525);
  const logoHeight = 54;

  return {
    '[Content_Types].xml': `${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/>`
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>',
    '_rels/.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets><definedNames>`
      + `<definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${sheetName}'!$A$${header}:$${last}$${end}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${sheetName}'!$${header}:$${header}</definedName></definedNames></workbook>`,
    'xl/_rels/workbook.xml.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': styles(),
    'xl/worksheets/sheet1.xml': `${HEAD}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetPr><tabColor rgb="${NAVY}"/><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}${end}"/>`
      + `<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="${header}" topLeftCell="A${header + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${header + 1}" sqref="A${header + 1}"/></sheetView></sheetViews>`
      + `<sheetFormatPr defaultRowHeight="16"/><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
      + `<sheetData>${top.join('')}<row r="${header}" ht="26" customHeight="1">${list.columns.map((c, i) => text(`${letter(i)}${header}`, c, STYLE.header)).join('')}</row>${rows.join('')}</sheetData>`
      + `<autoFilter ref="A${header}:${last}${end}"/><mergeCells count="${merged.length}">${merged.join('')}</mergeCells>`
      // Stripes by rule, so they stay in order when the list is sorted
      + (rows.length ? `<conditionalFormatting sqref="A${header + 1}:${last}${end}"><cfRule type="expression" dxfId="0" priority="1"><formula>MOD(ROW(),2)=${header % 2}</formula></cfRule></conditionalFormatting>` : '')
      + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/>'
      + `<headerFooter><oddFooter>&amp;L${safe(list.title)}&amp;R${safe(list.footer)}</oddFooter></headerFooter><drawing r:id="rId1"/></worksheet>`,
    'xl/worksheets/_rels/sheet1.xml.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/drawing" Target="../drawings/drawing1.xml"/></Relationships>`,
    'xl/drawings/_rels/drawing1.xml.rels': `${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/image" Target="../media/logo.png"/></Relationships>`,
    'xl/drawings/drawing1.xml': `${HEAD}<xdr:wsDr xmlns:xdr="${DRAWING}/spreadsheetDrawing" xmlns:a="${DRAWING}/main"><xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${inEmu(6)}</xdr:colOff><xdr:row>0</xdr:row><xdr:rowOff>${inEmu(7)}</xdr:rowOff></xdr:from>`
      + `<xdr:ext cx="${inEmu(logoHeight * LOGO.width / LOGO.height)}" cy="${inEmu(logoHeight)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="2" name="ConEG" descr="ConEG"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip xmlns:r="${REL}" r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill>`
      + `<xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${inEmu(logoHeight * LOGO.width / LOGO.height)}" cy="${inEmu(logoHeight)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor></xdr:wsDr>`,
  };
};

/** The logo is asked for first: without it nothing should be downloaded or recorded */
export const loadLogo = async () => {
  const response = await fetch(logoUrl);
  if (!response.ok) throw new Error('Logo not loaded');
  return new Uint8Array(await response.arrayBuffer());
};

export const excelFile = (list: ExcelList, logo: Uint8Array): Blob => {
  const files = Object.fromEntries(Object.entries(parts(list)).map(([name, text]) => [name, strToU8(text)]));
  return new Blob([zipSync({ ...files, 'xl/media/logo.png': logo })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
};
