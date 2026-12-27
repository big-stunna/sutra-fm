import { unzipSync, strFromU8 } from 'fflate';

export interface Extracted {
  text: string;
  /** True when the PDF has no usable text layer and needs OCR. */
  scanned: boolean;
  pages: number;
}

export type XmlParser = (xml: string) => Document;

export const MAX_DECOMPRESSED_BYTES = 16 * 1024 * 1024;

function defaultParseXml(xml: string): Document {
  return new DOMParser().parseFromString(xml, 'application/xml');
}

function xmlError(doc: Document): boolean {
  return doc.getElementsByTagName('parsererror').length > 0;
}

function localNameOf(node: Element): string {
  return (node.localName || node.nodeName.split(':').pop() || '').toLowerCase();
}

export function extractTextFromXmlDocument(doc: Document): string {
  if (xmlError(doc)) {
    throw new Error('This document contains invalid XML and could not be read.');
  }
  const paragraphs: string[] = [];
  let buffer = '';

  const flush = () => {
    const trimmed = buffer.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
    if (trimmed) paragraphs.push(trimmed);
    buffer = '';
  };

  const walk = (node: Node) => {
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const local = localNameOf(el);
    if (local === 't') {
      buffer += el.textContent ?? '';
      return;
    }
    if (local === 'tab') {
      buffer += ' ';
      return;
    }
    if (local === 'br' || local === 'cr') {
      buffer += '\n';
      return;
    }
    if (local === 'p') {
      if (buffer.trim()) flush();
      for (let i = 0; i < el.childNodes.length; i++) {
        walk(el.childNodes[i]);
      }
      flush();
      return;
    }
    for (let i = 0; i < el.childNodes.length; i++) {
      walk(el.childNodes[i]);
    }
  };

  if (doc.documentElement) {
    walk(doc.documentElement);
  }
  flush();
  return paragraphs.join('\n').trim();
}

function unzipFiltered(
  bytes: Uint8Array,
  matchEntry: (name: string) => boolean,
  maxBytes = MAX_DECOMPRESSED_BYTES,
): Record<string, Uint8Array> {
  let declaredTotal = 0;
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(bytes, {
      filter(file) {
        if (!matchEntry(file.name)) return false;
        const size = Number.isFinite(file.originalSize) && file.originalSize > 0 ? file.originalSize : 0;
        if (size > maxBytes || declaredTotal + size > maxBytes) {
          throw new Error('This document is too large to extract safely.');
        }
        declaredTotal += size;
        return true;
      },
    });
  } catch (e) {
    if (e instanceof Error && e.message.includes('too large')) throw e;
    throw new Error('This file could not be opened. It may be damaged or password protected.');
  }

  let actualTotal = 0;
  for (const data of Object.values(entries)) {
    actualTotal += data.byteLength;
    if (actualTotal > maxBytes) {
      throw new Error('This document is too large to extract safely.');
    }
  }
  return entries;
}

export function extractDocxFromBytes(bytes: Uint8Array, parseXml: XmlParser = defaultParseXml): Extracted {
  const entries = unzipFiltered(bytes, (name) => name.toLowerCase() === 'word/document.xml');
  const key = Object.keys(entries).find((name) => name.toLowerCase() === 'word/document.xml');
  if (!key) {
    throw new Error('This DOCX file is missing word/document.xml.');
  }
  const xml = strFromU8(entries[key]);
  const text = extractTextFromXmlDocument(parseXml(xml));
  return {
    text,
    scanned: false,
    pages: Math.max(1, Math.ceil(text.length / 2500)),
  };
}

const SLIDE_RE = /^ppt\/slides\/slide(\d+)\.xml$/i;

export function extractPptxFromBytes(bytes: Uint8Array, parseXml: XmlParser = defaultParseXml): Extracted {
  const entries = unzipFiltered(bytes, (name) => SLIDE_RE.test(name));
  const slideNames = Object.keys(entries)
    .map((name) => ({ name, match: SLIDE_RE.exec(name) }))
    .filter((item): item is { name: string; match: RegExpExecArray } => Boolean(item.match))
    .sort((a, b) => Number(a.match[1]) - Number(b.match[1]));

  if (slideNames.length === 0) {
    throw new Error('This PPTX file contains no readable slides.');
  }

  const slides: string[] = [];
  for (const { name } of slideNames) {
    const xml = strFromU8(entries[name]);
    const slideText = extractTextFromXmlDocument(parseXml(xml));
    if (slideText) slides.push(slideText);
  }

  return {
    text: slides.join('\n\n').trim(),
    scanned: false,
    pages: slideNames.length,
  };
}

export async function extractText(file: File): Promise<Extracted> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.docx')) {
    return extractDocxFromBytes(new Uint8Array(await file.arrayBuffer()));
  }
  if (lower.endsWith('.pptx')) {
    return extractPptxFromBytes(new Uint8Array(await file.arrayBuffer()));
  }
  if (!lower.endsWith('.pdf')) {
    return { text: (await file.text()).trim(), scanned: false, pages: 1 };
  }
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    let length = 0;
    for (let i = 1; i <= doc.numPages && length < 40_000; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      const text = content.items.map((it) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '')).join('');
      pages.push(text.trim());
      length += text.length;
    }
    const joined = pages.join('\n\n').trim();
    return { text: joined, scanned: joined.length / pages.length < 80, pages: doc.numPages };
  } catch {
    throw new Error('This PDF could not be opened. It may be damaged or password protected.');
  } finally {
    void task.destroy();
  }
}
