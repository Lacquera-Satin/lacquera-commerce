import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {nodeTestBundle} from './node-test-bundle.mjs';
async function load(file) {
  const bundle = await nodeTestBundle(file);
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
}
const {attachmentMime,xlsxMime} = await load('server/attachment-format.ts');
const {spreadsheet} = await load('server/admin-xlsx.ts');
const stored = Buffer.from(spreadsheet(['Item','Quantity'], [['Local workbook',12]]));
function compressedWorkbook(input) {
  const locals=[],directories=[];let cursor=0,offset=0;
  while(input.readUInt32LE(cursor)===0x04034b50){
    const header=Buffer.from(input.subarray(cursor,cursor+30)),nameSize=header.readUInt16LE(26),extra=header.readUInt16LE(28);
    const name=input.subarray(cursor+30,cursor+30+nameSize),size=header.readUInt32LE(22);
    const content=input.subarray(cursor+30+nameSize+extra,cursor+30+nameSize+extra+size),packed=deflateRawSync(content);
    header.writeUInt16LE(8,8);header.writeUInt32LE(packed.length,18);header.writeUInt16LE(0,28);
    locals.push(header,name,packed);
    const directory=Buffer.alloc(46);directory.writeUInt32LE(0x02014b50,0);directory.writeUInt16LE(20,4);directory.writeUInt16LE(20,6);directory.writeUInt16LE(8,10);
    directory.writeUInt32LE(header.readUInt32LE(14),16);directory.writeUInt32LE(packed.length,20);directory.writeUInt32LE(size,24);directory.writeUInt16LE(name.length,28);directory.writeUInt32LE(offset,42);
    directories.push(directory,name);offset+=header.length+name.length+packed.length;cursor+=30+nameSize+extra+size;
  }
  const central=Buffer.concat(directories),end=Buffer.alloc(22),count=directories.length/2;
  end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(count,8);end.writeUInt16LE(count,10);end.writeUInt32LE(central.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,central,end]);
}
assert.equal(await attachmentMime('报价.xlsx',stored),xlsxMime);
assert.equal(await attachmentMime('compressed.xlsx',compressedWorkbook(stored)),xlsxMime);
const rename=(from,to)=>{assert.equal(from.length,to.length);return Buffer.from(stored.toString('latin1').split(from).join(to),'latin1');};
for(const bytes of [
  Buffer.from('PK ordinary renamed zip'),
  Buffer.from('MZ executable renamed xlsx'),
  stored.subarray(0,stored.length-3),
  rename('xl/workbook.xml','xx/workbook.xml'),
  rename('sheet1.xml','macro1.bin'),
  (()=>{const result=Buffer.from(stored);result[result.indexOf(Buffer.from('<?xml'))+2]^=1;return result;})(),
  (()=>{const result=Buffer.from(stored);result.writeUInt32LE(0x7fffffff,22);return result;})(),
  (()=>{const result=compressedWorkbook(stored);result[30+result.readUInt16LE(26)]=255;return result;})(),
])assert.equal(await attachmentMime('invalid.xlsx',bytes),null);
assert.equal(await attachmentMime('workbook.zip',stored),null);
assert.equal(await attachmentMime('workbook.xlsm',stored),null);
assert.equal(await attachmentMime('normal.pdf',Buffer.from('%PDF-1.7\n')), 'application/pdf');
console.log('Stored and deflated real XLSX accepted; renamed ZIP/executable, missing OOXML, macro, corrupt CRC, truncated and oversized structures rejected.');
