// Client-side CV upload parsing for SIWESPath.
// The file is read in the browser only. Nothing here sends the file or its
// text to a server. Extraction is best effort: callers must show what was
// found and let the student edit every field before using the CV.

export const CV_MAX_BYTES = 5 * 1024 * 1024;
export const CV_ACCEPT = '.pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain';

const STATES = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT','Abuja','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];

const cleanLine = s => String(s || '')
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
  .replace(/[•●▪◦]/g, '-')
  .replace(/\s+/g, ' ')
  .trim();

export function normaliseCvText(text) {
  return String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map(cleanLine)
    .filter((line, i, arr) => line || (i > 0 && arr[i - 1]))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const HEADINGS = [
  ['objective', /^(professional\s+)?(summary|profile|objective|about( me)?|career objective|personal statement)$/i],
  ['education', /^(education|educational background|academic background|academic qualifications?|qualifications?)$/i],
  ['experience', /^(experience|work experience|employment( history)?|professional experience|internship( experience)?|industrial training|projects?|experience and projects|work history)$/i],
  ['skills', /^(skills|technical skills|core skills|competencies|core competencies|technologies|tools( and technologies)?|languages and tools)$/i],
  ['other', /^(certifications?|certificates?|awards?|honou?rs|references?|hobbies|interests|languages|referees?|personal details|contact( information)?|declaration)$/i],
];

function headingOf(line) {
  const t = line.replace(/[:\-–—]+$/, '').trim();
  if (t.length > 42) return null;
  for (const [name, re] of HEADINGS) if (re.test(t)) return name;
  return null;
}

function sectionsOf(lines) {
  const sections = { head: [], objective: [], education: [], experience: [], skills: [], other: [] };
  let current = 'head';
  for (const line of lines) {
    const h = headingOf(line);
    if (h) { current = h; continue; }
    // Inline heading, e.g. "Skills: Excel, Python"
    const inline = line.match(/^([A-Za-z ]{3,30}):\s*(.+)$/);
    if (inline) {
      const ih = headingOf(inline[1]);
      if (ih && ih !== 'other') { sections[ih].push(inline[2]); current = ih; continue; }
    }
    sections[current].push(line);
  }
  return sections;
}

const stripBullet = s => cleanLine(s).replace(/^[-*•·]\s*/, '').trim();

function findName(lines) {
  for (const raw of lines.slice(0, 8)) {
    const line = stripBullet(raw);
    if (!line || line.length > 48) continue;
    if (/@|https?:|www\.|\d{4,}|curriculum|resume|\bcv\b/i.test(line)) continue;
    if (headingOf(line)) continue;
    const words = line.split(/\s+/);
    if (words.length < 2 || words.length > 4) continue;
    if (!words.every(w => /^[A-Za-z][A-Za-z.'-]*$/.test(w))) continue;
    if (/\b(university|polytechnic|college|school|engineer|developer|student|graduate|manager|analyst|designer)\b/i.test(line)) continue;
    // Title Case or ALL CAPS reads like a name; a lowercase sentence does not.
    const nameLike = words.every(w => /^[A-Z]/.test(w));
    if (nameLike) return words.map(w => w.length > 1 && w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w).join(' ');
  }
  return '';
}

function findPhone(text) {
  const candidates = text.match(/(?:\+?234[\s\-()]*)?(?:0?[789][01]\d)[\s\-()]*\d{3}[\s\-()]*\d{4}\b|\+?\d[\d\s\-()]{8,16}\d/g) || [];
  for (const c of candidates) {
    const digits = c.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15) return c.replace(/\s+/g, ' ').trim();
  }
  return '';
}

export function extractCvFields(rawText) {
  const text = normaliseCvText(rawText);
  const lines = text.split('\n').map(s => s.trim()).filter(Boolean);
  const sections = sectionsOf(lines);
  const fields = {};

  const email = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || [])[0];
  if (email) fields.email = email.toLowerCase();
  const phone = findPhone(text);
  if (phone) fields.phone = phone;
  const name = findName(lines);
  if (name) fields.full_name = name;

  const eduLines = sections.education.length ? sections.education : lines;
  const institution = eduLines.find(l => /\b(university|polytechnic|college of|institute of|school of|academy)\b/i.test(l) && l.length <= 90)
    || lines.find(l => /\b(university|polytechnic)\b/i.test(l) && l.length <= 90);
  if (institution) fields.institution = stripBullet(institution).replace(/\s*[|·]\s*.*$/, '').trim();

  const coursePatterns = [
    /\b(?:course(?: of study)?|department|discipline)\s*[:\-]\s*(.+)/i,
    /\b(B\.?\s?(?:Sc|Eng|Tech|A|Ed)|HND|OND|ND|M\.?\s?Sc)\b\.?\s*(?:in|of)?\s+([A-Za-z][A-Za-z &/-]{2,60})/i,
    /\b(studying|studied)\s+([A-Za-z][A-Za-z &/-]{2,60})/i,
  ];
  for (const re of coursePatterns) {
    const m = text.match(re);
    if (m) {
      const course = cleanLine(m[m.length - 1]).replace(/\s*[|·,]\s*(19|20)\d{2}.*$/, '').replace(/[.\s]+$/, '');
      if (course.length >= 3 && course.length <= 70 && !/@/.test(course)) { fields.course = course; break; }
    }
  }
  if (!fields.course) {
    const courseLine = eduLines.find(l =>
      /\b(engineering|science|technology|administration|accounting|economics|mathematics|physics|chemistry|biology|law|medicine|nursing|education|architecture|statistics|geology|agriculture|marketing|finance|management)\b/i.test(l)
      && l.length <= 70 && l !== institution && !headingOf(l) && !/@|\d{4}/.test(l));
    if (courseLine) fields.course = stripBullet(courseLine).replace(/\s*[|·]\s*.*$/, '').trim();
  }

  const level = text.match(/\b([1-6]00)\s*(?:level|l\b)/i) || text.match(/\b(ND|HND)\s*([12])\b/i) || text.match(/\b(final year)\b/i);
  if (level) fields.level = level[2] && /^(ND|HND)$/i.test(level[1]) ? level[1].toUpperCase() + ' ' + level[2] : level[1];

  const cgpa = text.match(/\b(?:cgpa|gpa)\s*[:\-]?\s*(\d(?:\.\d{1,2})?)\s*(?:\/|out of)\s*([45](?:\.0)?)/i)
    || text.match(/\b(?:cgpa|gpa)\s*[:\-]?\s*([0-4]\.\d{1,2}|5\.0)\b/i);
  if (cgpa) fields.cgpa = cgpa[2] ? cgpa[1] + '/' + Number(cgpa[2]).toFixed(1) : cgpa[1];

  const stateMatch = text.match(new RegExp('\\b(' + STATES.join('|') + ')\\s+State\\b', 'i'));
  if (stateMatch) fields.state = STATES.find(s => s.toLowerCase() === stateMatch[1].toLowerCase()) || stateMatch[1];

  if (sections.objective.length) {
    const objective = sections.objective.map(stripBullet).filter(Boolean).join(' ').slice(0, 600).trim();
    if (objective.length >= 20) fields.objective = objective;
  }
  if (sections.skills.length) {
    const skills = sections.skills.map(stripBullet).filter(Boolean)
      .flatMap(l => l.split(/\s*[|;]\s*/)).map(s => s.trim()).filter(Boolean)
      .join(', ').replace(/,\s*,/g, ',').slice(0, 500).trim();
    if (skills) fields.skills = skills;
  }
  if (sections.experience.length) {
    const experience = sections.experience.map(stripBullet).filter(Boolean).slice(0, 14).join('\n').slice(0, 1800).trim();
    if (experience) fields.experience = experience;
  }

  const labels = { full_name: 'name', email: 'email', phone: 'phone', institution: 'institution', course: 'course', level: 'level', cgpa: 'CGPA', state: 'state', objective: 'summary', skills: 'skills', experience: 'experience' };
  const found = Object.keys(fields).map(k => labels[k] || k);
  return { fields, found, textLength: text.length, lineCount: lines.length };
}

async function inflate(bytes, format) {
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot unpack that file. Try a .txt file, or paste your CV text instead.');
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// ---- DOCX (a zip holding word/document.xml) ----
export async function extractDocxText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  // Find End Of Central Directory.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66000); i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('That .docx file looks damaged. Open it in Word or Google Docs, save it again, then upload the new copy.');
  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  let entry = null;
  for (let n = 0; n < count && offset + 46 <= bytes.length; n++) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLen));
    if (name === 'word/document.xml') entry = { method, compressedSize, localOffset };
    offset += 46 + nameLen + extraLen + commentLen;
  }
  if (!entry) throw new Error('That file is not a normal Word .docx. Save it as .docx, PDF or .txt and try again.');
  const lo = entry.localOffset;
  if (view.getUint32(lo, true) !== 0x04034b50) throw new Error('That .docx file looks damaged. Save a fresh copy and try again.');
  const dataStart = lo + 30 + view.getUint16(lo + 26, true) + view.getUint16(lo + 28, true);
  const compressed = bytes.slice(dataStart, dataStart + entry.compressedSize);
  const xmlBytes = entry.method === 0 ? compressed : entry.method === 8 ? await inflate(compressed, 'deflate-raw') : null;
  if (!xmlBytes) throw new Error('That .docx uses a compression this browser cannot read. Save it as PDF or .txt and try again.');
  const xml = decoder.decode(xmlBytes);
  const text = xml
    .replace(/<w:tab[^>]*\/>/g, ' ')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, '&');
  return normaliseCvText(text);
}

// ---- PDF (text streams + ToUnicode maps, best effort) ----
function pdfLiteral(bytes, start) {
  // start points at '('. Returns [decodedBytes, nextIndex].
  const out = [];
  let i = start + 1, depth = 1;
  while (i < bytes.length && depth > 0) {
    const b = bytes[i++];
    if (b === 0x5c) { // backslash
      const c = bytes[i++];
      if (c === 0x6e) out.push(0x0a);
      else if (c === 0x72) out.push(0x0d);
      else if (c === 0x74) out.push(0x09);
      else if (c >= 0x30 && c <= 0x37) {
        let oct = String.fromCharCode(c);
        for (let k = 0; k < 2 && bytes[i] >= 0x30 && bytes[i] <= 0x37; k++) oct += String.fromCharCode(bytes[i++]);
        out.push(parseInt(oct, 8) & 0xff);
      } else if (c === 0x0a || c === 0x0d) { if (c === 0x0d && bytes[i] === 0x0a) i++; }
      else if (c !== undefined) out.push(c);
    } else if (b === 0x28) { depth++; out.push(b); }
    else if (b === 0x29) { depth--; if (depth > 0) out.push(b); }
    else out.push(b);
  }
  return [new Uint8Array(out), i];
}

function decodePdfBytes(bytes, toUnicode) {
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    try { return new TextDecoder('utf-16be').decode(bytes.slice(2)); } catch { /* fall through */ }
  }
  // Glyph codes mapped through a ToUnicode CMap (common in Canva/Docs PDFs).
  if (toUnicode.size && bytes.length >= 2 && bytes.length % 2 === 0) {
    let mapped = '', hits = 0, total = bytes.length / 2;
    for (let i = 0; i < bytes.length; i += 2) {
      const code = (bytes[i] << 8) | bytes[i + 1];
      if (toUnicode.has(code)) { mapped += toUnicode.get(code); hits++; }
      else if (bytes[i] === 0 && bytes[i + 1] >= 0x20 && bytes[i + 1] < 0x7f) { mapped += String.fromCharCode(bytes[i + 1]); hits++; }
      else mapped += '�';
    }
    if (hits / total >= 0.7) return mapped;
  }
  let s = '';
  for (const b of bytes) s += b >= 0x20 || b === 0x0a ? String.fromCharCode(b) : ' ';
  return s.replace(/�/g, '');
}

function parseToUnicode(text, map) {
  const hexToStr = hex => {
    let s = '';
    for (let i = 0; i + 3 < hex.length + 1 && i < hex.length; i += 4) {
      const code = parseInt(hex.slice(i, i + 4), 16);
      if (!Number.isNaN(code)) s += String.fromCharCode(code);
    }
    return s;
  };
  for (const m of text.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
    // bfchar pairs only appear inside CMap streams; bfrange handled below.
    if (m[1].length <= 4) map.set(parseInt(m[1], 16), hexToStr(m[2]));
  }
  for (const m of text.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
    const lo = parseInt(m[1], 16), hi = parseInt(m[2], 16);
    const base = parseInt(m[3].slice(-4), 16);
    if (hi - lo >= 0 && hi - lo < 512) {
      for (let c = lo; c <= hi; c++) map.set(c, String.fromCharCode(base + (c - lo)));
    }
  }
}

function pdfContentText(bytes, toUnicode) {
  const latin = new TextDecoder('latin1').decode(bytes);
  let out = '';
  let i = 0;
  const tokens = [];
  while (i < bytes.length) {
    const b = bytes[i];
    if (b === 0x28) { // (literal)
      const [decoded, next] = pdfLiteral(bytes, i);
      tokens.push({ t: 'str', v: decodePdfBytes(decoded, toUnicode) });
      i = next;
    } else if (b === 0x3c && bytes[i + 1] !== 0x3c) { // <hex>
      const end = latin.indexOf('>', i);
      if (end < 0) break;
      const hex = latin.slice(i + 1, end).replace(/\s+/g, '');
      const padded = hex.length % 2 ? hex + '0' : hex;
      const arr = new Uint8Array(padded.length / 2);
      for (let k = 0; k < arr.length; k++) arr[k] = parseInt(padded.slice(k * 2, k * 2 + 2), 16);
      tokens.push({ t: 'str', v: decodePdfBytes(arr, toUnicode) });
      i = end + 1;
    } else if (b === 0x5b) { tokens.push({ t: '[' }); i++; }
    else if (b === 0x5d) { tokens.push({ t: ']' }); i++; }
    else if (b === 0x27 || b === 0x22) { tokens.push({ t: 'op', v: String.fromCharCode(b) }); i++; }
    else if ((b >= 0x41 && b <= 0x5a) || (b >= 0x61 && b <= 0x7a) || b === 0x2a) {
      let j = i;
      while (j < bytes.length && /[A-Za-z*]/.test(String.fromCharCode(bytes[j]))) j++;
      tokens.push({ t: 'op', v: latin.slice(i, j) });
      i = j;
    } else if ((b >= 0x30 && b <= 0x39) || b === 0x2d || b === 0x2e) {
      let j = i;
      while (j < bytes.length && /[0-9.\-]/.test(String.fromCharCode(bytes[j]))) j++;
      tokens.push({ t: 'num', v: parseFloat(latin.slice(i, j)) });
      i = j;
    } else i++;
  }
  const stack = [];
  for (const tok of tokens) {
    if (tok.t === 'str' || tok.t === 'num' || tok.t === '[') { stack.push(tok); continue; }
    if (tok.t === ']') {
      const items = [];
      while (stack.length && stack[stack.length - 1].t !== '[') items.unshift(stack.pop());
      stack.pop();
      let s = '';
      for (const item of items) {
        if (item.t === 'str') s += item.v;
        else if (item.t === 'num' && item.v < -120 && !s.endsWith(' ')) s += ' ';
      }
      stack.push({ t: 'str', v: s });
      continue;
    }
    // operator
    const op = tok.v;
    if (op === 'Tj' || op === "'" || op === '"') {
      const str = [...stack].reverse().find(x => x.t === 'str');
      if (str) out += (op === 'Tj' ? '' : '\n') + str.v;
      if (op === 'Tj') out += '\n';
    } else if (op === 'TJ') {
      const str = [...stack].reverse().find(x => x.t === 'str');
      if (str) out += str.v + '\n';
    } else if (op === 'Td' || op === 'TD' || op === 'T*' || op === 'ET') {
      if (!out.endsWith('\n')) out += '\n';
    }
    stack.length = 0;
  }
  return out;
}

export async function extractPdfText(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  const latin = new TextDecoder('latin1').decode(bytes);
  if (!latin.startsWith('%PDF')) throw new Error('That file is not really a PDF. Export it as PDF again, or upload .docx or .txt.');
  if (/\/Encrypt\b/.test(latin)) throw new Error('That PDF is password protected, so we cannot read it. Remove the password, or upload .docx or .txt.');
  const streams = [];
  let idx = 0;
  while (true) {
    const s = latin.indexOf('stream', idx);
    if (s < 0) break;
    let start = s + 6;
    if (latin[start] === '\r') start++;
    if (latin[start] === '\n') start++;
    const e = latin.indexOf('endstream', start);
    if (e < 0) break;
    let end = e;
    while (end > start && (latin[end - 1] === '\n' || latin[end - 1] === '\r')) end--;
    streams.push(bytes.slice(start, end));
    idx = e + 9;
  }
  const decoded = [];
  for (const raw of streams) {
    let data = raw;
    try { data = await inflate(raw, 'deflate'); }
    catch { try { data = await inflate(raw, 'deflate-raw'); } catch { data = raw; } }
    decoded.push(data);
  }
  const toUnicode = new Map();
  for (const data of decoded) {
    const t = new TextDecoder('latin1').decode(data);
    if (t.includes('beginbfchar') || t.includes('beginbfrange')) parseToUnicode(t, toUnicode);
  }
  let text = '';
  for (const data of decoded) {
    const t = new TextDecoder('latin1').decode(data);
    if (/\b(Tj|TJ)\b/.test(t) || t.includes(") '") || t.includes(') "')) {
      text += pdfContentText(data, toUnicode) + '\n';
    }
  }
  const cleaned = normaliseCvText(text.replace(/�/g, ' '));
  const letters = (cleaned.match(/[A-Za-z]/g) || []).length;
  if (letters < 40) {
    throw new Error('We could not read text from that PDF. It may be a scanned photo of a CV. Upload the original PDF, .docx or .txt, or paste the text below.');
  }
  return cleaned;
}

export async function extractCvText(file) {
  const name = String(file?.name || '');
  const ext = (name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || '';
  if (!['pdf', 'docx', 'txt'].includes(ext)) {
    throw new Error(ext === 'doc'
      ? 'Old .doc files cannot be read here. Open it in Word or Google Docs and save as .docx or PDF, then upload that.'
      : 'Upload a PDF, .docx or .txt CV. Photos and other file types cannot be read here.');
  }
  if (!file.size) throw new Error('That file is empty. Choose your CV file again.');
  if (file.size > CV_MAX_BYTES) throw new Error('That file is bigger than 5 MB. Export a smaller PDF, or upload .docx or .txt.');
  const buffer = await file.arrayBuffer();
  if (ext === 'txt') {
    let text = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
    if ((text.match(/�/g) || []).length > 5) text = new TextDecoder('windows-1252').decode(buffer);
    const cleaned = normaliseCvText(text);
    if (cleaned.length < 20) throw new Error('That .txt file has almost no text in it. Check it is really your CV.');
    return cleaned;
  }
  return ext === 'docx' ? extractDocxText(buffer) : extractPdfText(buffer);
}
