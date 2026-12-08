const xml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!)).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
const encoder = new TextEncoder();
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function header(size: number) {
  const bytes = new Uint8Array(size);
  return {bytes, view: new DataView(bytes.buffer)};
}
// Stored ZIP entries keep the small OOXML export independent of Node-only libraries.
function zip(files: Record<string, string>) {
  const local: Uint8Array[] = [], central: Uint8Array[] = [];
  let offset = 0, directorySize = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path), data = encoder.encode(content), crc = crc32(data);
    const h = header(30 + name.length);
    h.view.setUint32(0, 0x04034b50, true); h.view.setUint16(4, 20, true);
    h.view.setUint32(14, crc, true); h.view.setUint32(18, data.length, true); h.view.setUint32(22, data.length, true);
    h.view.setUint16(26, name.length, true); h.bytes.set(name, 30);
    local.push(h.bytes, data);
    const d = header(46 + name.length);
    d.view.setUint32(0, 0x02014b50, true); d.view.setUint16(4, 20, true); d.view.setUint16(6, 20, true);
    d.view.setUint32(16, crc, true); d.view.setUint32(20, data.length, true); d.view.setUint32(24, data.length, true);
    d.view.setUint16(28, name.length, true); d.view.setUint32(42, offset, true); d.bytes.set(name, 46);
    central.push(d.bytes); directorySize += d.bytes.length; offset += h.bytes.length + data.length;
  }
  const end = header(22), count = central.length;
  end.view.setUint32(0, 0x06054b50, true); end.view.setUint16(8, count, true); end.view.setUint16(10, count, true);
  end.view.setUint32(12, directorySize, true); end.view.setUint32(16, offset, true);
  const result = new Uint8Array(offset + directorySize + end.bytes.length);
  let cursor = 0;
  for (const part of [...local, ...central, end.bytes]) { result.set(part, cursor); cursor += part.length; }
  return result;
}
export function spreadsheet(headers: string[], rows: unknown[][]) {
  const column = (index: number) => {
    let text = '';
    for (let n = index + 1; n; n = Math.floor((n - 1) / 26)) text = String.fromCharCode(65 + (n - 1) % 26) + text;
    return text;
  };
  const sheet = [headers, ...rows].map((row, index) => '<row r="' + (index + 1) + '">' + row.map((value, i) => {
    const ref = column(i) + (index + 1);
    return typeof value === 'number' && Number.isFinite(value)
      ? `<c r="${ref}"><v>${value}</v></c>`
      : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
  }).join('') + '</row>').join('');
  return zip({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Records" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml': '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>' + sheet + '</sheetData></worksheet>',
  });
}
