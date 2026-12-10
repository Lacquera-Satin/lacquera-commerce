export const xlsxMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const decoder = new TextDecoder('utf-8', {fatal: true, ignoreBOM: false});
function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
async function validWorkbook(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 22 || view.getUint32(0, true) !== 0x04034b50) return false;
  let end = bytes.length - 22;
  while (end >= Math.max(0, bytes.length - 65557) && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50 || end + 22 + view.getUint16(end + 20, true) !== bytes.length) return false;
  const count = view.getUint16(end + 10, true), start = view.getUint32(end + 16, true);
  if (!count || count > 2048 || view.getUint16(end + 4, true) || view.getUint16(end + 6, true)
    || view.getUint16(end + 8, true) !== count || start + view.getUint32(end + 12, true) !== end) return false;
  const entries = new Map<string, {data: Uint8Array; size: number; crc: number; method: number}>();
  let offset = start, expanded = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || view.getUint32(offset, true) !== 0x02014b50) return false;
    const flags = view.getUint16(offset + 8, true), method = view.getUint16(offset + 10, true);
    const packed = view.getUint32(offset + 20, true), size = view.getUint32(offset + 24, true);
    const nameSize = view.getUint16(offset + 28, true), extra = view.getUint16(offset + 30, true), comment = view.getUint16(offset + 32, true);
    const local = view.getUint32(offset + 42, true);
    if (offset + 46 + nameSize + extra + comment > end || flags & 1 || ![0, 8].includes(method)
      || view.getUint16(offset + 34, true) || local + 30 > start) return false;
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameSize));
    if (!name || entries.has(name) || /(^\/|\\|(?:^|\/)\.\.(?:\/|$)|[\x00-\x1f])/i.test(name)
      || /vba|macro|activex|embeddings|(?:^|\/)[^/]+\.(?:exe|dll|com|bat|cmd|ps1|xlsm|xlam|xlsb)$/i.test(name)) return false;
    if (view.getUint32(local, true) !== 0x04034b50 || view.getUint16(local + 6, true) !== flags
      || view.getUint16(local + 8, true) !== method || view.getUint16(local + 26, true) !== nameSize) return false;
    if (!(flags & 8) && (view.getUint32(local + 18, true) !== packed || view.getUint32(local + 22, true) !== size
      || view.getUint32(local + 14, true) !== view.getUint32(offset + 16, true))) return false;
    const dataStart = local + 30 + nameSize + view.getUint16(local + 28, true);
    if (dataStart + packed > start || decoder.decode(bytes.subarray(local + 30, local + 30 + nameSize)) !== name) return false;
    expanded += size;
    if (expanded > 64 * 1024 * 1024 || size > 16 * 1024 * 1024) return false;
    entries.set(name, {data: bytes.subarray(dataStart, dataStart + packed), size, crc: view.getUint32(offset + 16, true), method});
    offset += 46 + nameSize + extra + comment;
  }
  if (offset !== end) return false;
  const required = ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels'];
  const sheets = [...entries.keys()].filter(name => /^xl\/worksheets\/[^/]+\.xml$/.test(name));
  if (!sheets.length || required.some(name => !entries.has(name))) return false;
  const xml = new Map<string, string>();
  for (const name of [...required, ...sheets]) {
    const entry = entries.get(name)!;
    if (entry.size > 4 * 1024 * 1024) return false;
    let data = entry.data;
    if (entry.method === 8) {
      const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const chunks: Uint8Array[] = []; let size = 0;
      for (;;) {
        const {done, value} = await reader.read(); if (done) break;
        size += value.length;
        if (size > entry.size) { await reader.cancel(); return false; }
        chunks.push(value);
      }
      data = new Uint8Array(size); let position = 0;
      for (const chunk of chunks) { data.set(chunk, position); position += chunk.length; }
    }
    if (data.length !== entry.size || crc32(data) !== entry.crc) return false;
    const text = decoder.decode(data);
    if (/<!DOCTYPE|<!ENTITY|macroEnabled|vbaProject|activeX/i.test(text)) return false;
    xml.set(name, text);
  }
  const types = xml.get('[Content_Types].xml')!;
  const root = (text: string, tag: string) => new RegExp('^\\s*(?:<\\?xml[^?]*\\?>\\s*)?<' + tag + '(?:\\s|>)').test(text);
  const tags = (text: string, tag: string) => [...text.matchAll(new RegExp('<' + tag + '\\s+([^>]+)>', 'g'))]
    .map(match => Object.fromEntries([...match[1].matchAll(/([\w:]+)\s*=\s*(["'])(.*?)\2/g)].map(attribute => [attribute[1], attribute[3]])));
  const overrides = tags(types, 'Override');
  const relationships = tags(xml.get('xl/_rels/workbook.xml.rels')!, 'Relationship');
  const workbookSheets = tags(xml.get('xl/workbook.xml')!, 'sheet');
  if (!overrides.some(part => part.PartName === '/xl/workbook.xml' && part.ContentType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml')
    || !tags(xml.get('_rels/.rels')!, 'Relationship').some(part => part.Target === 'xl/workbook.xml' && part.Type?.endsWith('/officeDocument'))
    || !workbookSheets.length || !workbookSheets.every(sheet => relationships.some(part =>
      part.Id === sheet['r:id'] && part.Type?.endsWith('/worksheet') && !part.TargetMode
      && sheets.includes('xl/' + part.Target?.replace(/^\/xl\//, ''))))
    || !sheets.every(name => overrides.some(part => part.PartName === '/' + name && part.ContentType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'))) return false;
  return root(types, 'Types') && types.includes('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml')
    && root(xml.get('_rels/.rels')!, 'Relationships') && xml.get('_rels/.rels')!.includes('xl/workbook.xml')
    && root(xml.get('xl/workbook.xml')!, 'workbook') && /<sheets[\s>]/.test(xml.get('xl/workbook.xml')!)
    && root(xml.get('xl/_rels/workbook.xml.rels')!, 'Relationships')
    && sheets.every(name => root(xml.get(name)!, 'worksheet'));
}
export async function attachmentMime(name: string, bytes: Uint8Array, allowPdf = true): Promise<string | null> {
  if (/\.png$/i.test(name) && bytes.slice(0, 8).every((byte, i) => byte === [137,80,78,71,13,10,26,10][i]) && bytes.length >= 8) return 'image/png';
  if (/\.jpe?g$/i.test(name) && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (allowPdf && /\.pdf$/i.test(name) && bytes.length >= 5 && bytes.slice(0, 5).every((byte, i) => byte === [37,80,68,70,45][i])) return 'application/pdf';
  if (!/\.xlsx$/i.test(name)) return null;
  try { return await validWorkbook(bytes) ? xlsxMime : null; }
  catch (error) {
    if (error instanceof RangeError || error instanceof TypeError || error instanceof DOMException) return null;
    throw error;
  }
}
