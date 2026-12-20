/*
 * Gera uma planilha .xlsx simples (uma aba) sem biblioteca: o formato é um zip de arquivos XML.
 * Excel, Google Sheets e LibreOffice abrem; os valores vão como número, então dá para somar e editar.
 */

export type Cell =
  | null
  /** wrap: quebra a linha dentro da célula; sem ele, o texto avança sobre as vizinhas vazias */
  | { type: 'text'; value: string; bold?: boolean; wrap?: boolean }
  /** Sem casas decimais, a não ser que `decimals` peça duas */
  | { type: 'number'; value: number; bold?: boolean; decimals?: boolean }
  /** Meia-noite UTC; aparece no formato de data de quem abrir */
  | { type: 'date'; value: number }
  /** Fórmula sem o "=", com o resultado já calculado para quem só visualiza */
  | { type: 'formula'; formula: string; value: number; bold?: boolean; decimals?: boolean };

export interface SheetOptions {
  name: string;
  rows: Cell[][];
  /** Largura de cada coluna, em caracteres */
  widths: number[];
  rtl: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Dias entre 30/12/1899 (o "zero" do Excel) e 01/01/1970 */
const EXCEL_EPOCH = 25569;

/** Posição de cada estilo em stylesXml (cellXfs). O 0 é o padrão da planilha: o Excel ignora o alinhamento dele. */
const STYLE = { text: 0, bold: 1, wrap: 2, date: 3, integer: 4, boldInteger: 5, decimal: 6, boldDecimal: 7 };

const numberStyle = ({ bold, decimals }: { bold?: boolean; decimals?: boolean }) =>
  decimals ? (bold ? STYLE.boldDecimal : STYLE.decimal) : bold ? STYLE.boldInteger : STYLE.integer;

const escapeXml = (text: string) =>
  text
    // Caracteres de controle são inválidos em XML e fariam o Excel recusar o arquivo
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** 0 → A, 1 → B… (a planilha tem bem menos de 26 colunas) */
export const columnName = (index: number) => String.fromCharCode(65 + index);

function cellXml(cell: Cell, ref: string): string {
  if (!cell) return '';
  switch (cell.type) {
    case 'text':
      return `<c r="${ref}" s="${cell.bold ? STYLE.bold : cell.wrap ? STYLE.wrap : STYLE.text}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
    case 'number':
      return `<c r="${ref}" s="${numberStyle(cell)}"><v>${cell.value}</v></c>`;
    case 'date':
      return `<c r="${ref}" s="${STYLE.date}"><v>${cell.value / DAY_MS + EXCEL_EPOCH}</v></c>`;
    case 'formula':
      return `<c r="${ref}" s="${numberStyle(cell)}"><f>${escapeXml(cell.formula)}</f><v>${cell.value}</v></c>`;
  }
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';

function sheetXml({ rows, widths, rtl }: SheetOptions) {
  const cols = widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join('');
  const data = rows
    .map((row, r) => `<row r="${r + 1}">${row.map((cell, c) => cellXml(cell, `${columnName(c)}${r + 1}`)).join('')}</row>`)
    .join('');
  return `${XML}<worksheet xmlns="${MAIN_NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ''}><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols}</cols><sheetData>${data}</sheetData><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}

const stylesXml = () => {
  // Formatos prontos do Excel: 3 = #,##0 · 4 = #,##0.00 · 14 = data
  const xf = (format: number, font: number, wrap = false) =>
    `<xf numFmtId="${format}" fontId="${font}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyAlignment="1"><alignment vertical="top"${wrap ? ' wrapText="1"' : ''}/></xf>`;
  return `${XML}<styleSheet xmlns="${MAIN_NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">${xf(0, 0)}${xf(0, 1)}${xf(0, 0, true)}${xf(14, 0)}${xf(3, 0)}${xf(3, 1)}${xf(4, 0)}${xf(4, 1)}</cellXfs></styleSheet>`;
};

/* ---------------------------- zip (sem compressão) ---------------------------- */

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

/** Campos do zip em little-endian: [tamanho em bytes, valor] */
function pack(fields: [2 | 4, number][]) {
  const bytes = new Uint8Array(fields.reduce((sum, [size]) => sum + size, 0));
  const view = new DataView(bytes.buffer);
  let offset = 0;
  for (const [size, value] of fields) {
    if (size === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
    offset += size;
  }
  return bytes;
}

function zip(files: Record<string, string>): Uint8Array {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path);
    const data = encoder.encode(content);
    // versão, opções, método (0 = sem compressão), hora, data (01/01/1980), CRC, tamanhos, tamanho do nome, extra
    const common: [2 | 4, number][] = [[2, 20], [2, 0], [2, 0], [2, 0], [2, 0x21], [4, crc32(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
    const header = pack([[4, 0x04034b50], ...common]);
    directory.push(pack([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
    parts.push(header, name, data);
    offset += header.length + name.length + data.length;
  }
  const count = Object.keys(files).length;
  const directorySize = directory.reduce((sum, part) => sum + part.length, 0);
  const all = [...parts, ...directory, pack([[4, 0x06054b50], [2, 0], [2, 0], [2, count], [2, count], [4, directorySize], [4, offset], [2, 0]])];
  const result = new Uint8Array(all.reduce((sum, part) => sum + part.length, 0));
  let position = 0;
  for (const part of all) {
    result.set(part, position);
    position += part.length;
  }
  return result;
}

export function buildXlsx(options: SheetOptions): Uint8Array {
  // O Excel recusa estes caracteres no nome da aba, e mais de 31 letras
  const name = escapeXml(options.name.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31));
  return zip({
    '[Content_Types].xml': `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `${XML}<Relationships xmlns="${PACKAGE_REL_NS}"><Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${XML}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}"><sheets><sheet name="${name}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="${PACKAGE_REL_NS}"><Relationship Id="rId1" Type="${REL_NS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL_NS}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': stylesXml(),
    'xl/worksheets/sheet1.xml': sheetXml(options),
  });
}
