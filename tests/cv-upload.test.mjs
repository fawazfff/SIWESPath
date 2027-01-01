import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { deflateSync, deflateRawSync } from 'node:zlib';
import { extractCvFields, extractCvText, extractPdfText, CV_MAX_BYTES } from '../cv-upload.mjs';

const SAMPLE = `Adaeze Okafor
adaeze.okafor@example.com | 0803 123 4567 | Lagos State
Summary
Final year student seeking practical experience in network support.
Education
University of Lagos
B.Sc Computer Science
300 level, CGPA 3.8/5.0
Skills
Python, Excel | Report writing
Experience
Built a class attendance spreadsheet used by 40 students
Helped set up lab computers for a coding club`;

test('extracts fields from CV text without inventing missing ones', () => {
  const { fields, found } = extractCvFields(SAMPLE);
  assert.equal(fields.full_name, 'Adaeze Okafor');
  assert.equal(fields.email, 'adaeze.okafor@example.com');
  assert.match(fields.phone, /0803/);
  assert.equal(fields.institution, 'University of Lagos');
  assert.match(fields.course, /Computer Science/);
  assert.equal(fields.level, '300');
  assert.equal(fields.cgpa, '3.8/5.0');
  assert.equal(fields.state, 'Lagos');
  assert.match(fields.skills, /Python/);
  assert.match(fields.experience, /attendance spreadsheet/);
  assert.match(fields.objective, /network support/);
  assert.ok(found.includes('name') && found.includes('skills'));
  const sparse = extractCvFields('Hello world this is not a cv at all really');
  assert.equal(sparse.fields.institution, undefined);
});

const fakeFile = (name, bytes) => ({
  name,
  size: bytes.length,
  arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
});

test('reads txt and rejects unsupported, empty and oversize files clearly', async () => {
  const text = await extractCvText(fakeFile('cv.txt', Buffer.from(SAMPLE)));
  assert.match(text, /Adaeze Okafor/);
  await assert.rejects(() => extractCvText(fakeFile('cv.doc', Buffer.from(SAMPLE))), /save as \.docx or PDF/);
  await assert.rejects(() => extractCvText(fakeFile('cv.png', Buffer.from(SAMPLE))), /Photos/);
  await assert.rejects(() => extractCvText(fakeFile('cv.txt', Buffer.alloc(0))), /empty/);
  const big = { name: 'cv.pdf', size: CV_MAX_BYTES + 1, arrayBuffer: async () => new ArrayBuffer(0) };
  await assert.rejects(() => extractCvText(big), /5 MB/);
});

function docxBytes() {
  const xml = '<?xml version="1.0"?><w:document xmlns:w="x"><w:body>' +
    SAMPLE.split('\n').map(l => `<w:p><w:r><w:t>${l.replace(/&/g, '&amp;')}</w:t></w:r></w:p>`).join('') +
    '</w:body></w:document>';
  const name = Buffer.from('word/document.xml');
  const data = deflateRawSync(Buffer.from(xml));
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18); local.writeUInt32LE(xml.length, 22);
  local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10);
  central.writeUInt32LE(data.length, 20); central.writeUInt32LE(xml.length, 24);
  central.writeUInt16LE(name.length, 28);
  const cdOffset = local.length + name.length + data.length;
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(central.length + name.length, 12); eocd.writeUInt32LE(cdOffset, 16);
  return Buffer.concat([local, name, data, central, name, eocd]);
}

test('reads docx on device', async () => {
  const text = await extractCvText(fakeFile('cv.docx', docxBytes()));
  assert.match(text, /University of Lagos/);
  assert.equal(extractCvFields(text).fields.full_name, 'Adaeze Okafor');
});

function pdfBytes(content) {
  const stream = deflateSync(Buffer.from(content));
  return Buffer.concat([
    Buffer.from('%PDF-1.4\n1 0 obj<</Length ' + stream.length + '/Filter/FlateDecode>>stream\n'),
    stream,
    Buffer.from('\nendstream endobj\n%%EOF'),
  ]);
}

test('reads text PDF and refuses scanned or protected PDFs honestly', async () => {
  const lines = SAMPLE.split('\n').map(l => `(${l.replace(/([()\\])/g, '\\$1')}) Tj T*`).join('\n');
  const text = await extractPdfText(new Uint8Array(pdfBytes('BT /F1 12 Tf ' + lines + ' ET')).buffer);
  assert.match(text, /Adaeze Okafor/);
  assert.equal(extractCvFields(text).fields.email, 'adaeze.okafor@example.com');
  await assert.rejects(
    () => extractPdfText(new Uint8Array(pdfBytes('q 612 0 0 792 0 0 cm /Im1 Do Q')).buffer),
    /scanned photo/);
  await assert.rejects(
    () => extractPdfText(new Uint8Array(Buffer.from('%PDF-1.4 /Encrypt 5 0 R')).buffer),
    /password protected/);
});

test('CV builder offers upload with privacy note and keeps manual builder', () => {
  const features = readFileSync('features.mjs', 'utf8');
  assert.match(features, /Already have a CV\? Upload it/);
  assert.match(features, /id="cv-file"[^>]*accept="\.pdf,\.docx,\.txt/);
  assert.match(features, /not sent to SIWESPath or any server/);
  assert.match(features, /import\('\.\/cv-upload\.mjs'\)/);
  assert.match(features, /Build my CV/);
  assert.match(features, /Print \/ save PDF/);
  assert.match(features, /could not recognise/);
  const shells = readdirSync('.').filter(f => f.endsWith('.html'));
  assert.ok(shells.length >= 20);
  for (const f of shells) {
    const html = readFileSync(f, 'utf8');
    assert.match(html, /id="cv-upload"/, f);
    assert.match(html, /\.cv-file-input\{[^}]*min-height:56px/, f);
  }
});
