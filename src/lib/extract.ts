export interface Extracted {
  text: string;
  /** True when the PDF has no usable text layer and needs OCR. */
  scanned: boolean;
  pages: number;
}

export async function extractText(file: File): Promise<Extracted> {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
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
