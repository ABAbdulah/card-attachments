import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { HttpError } from '../../middleware/error.js';
import type { PageText } from './types.js';

/** Years of statements fit in this. A small file can claim far more pages, and reading them would block everyone else. */
const MAX_PAGES = 300;

/** Reads positioned text from a PDF held in memory. Nothing is written to disk. */
export async function extractPdfText(data: Uint8Array, password?: string): Promise<PageText[]> {
  const task = getDocument({ data, password, useSystemFonts: true });
  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PAGES) {
      throw new HttpError(422, `This PDF has more than ${MAX_PAGES} pages. Upload one statement at a time.`, 'TOO_LONG');
    }
    const pages: PageText[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      pages.push({
        width: page.getViewport({ scale: 1 }).width,
        items: content.items.flatMap((item) =>
          'str' in item && item.str.trim()
            ? [{ text: item.str.trim(), x: item.transform[4] as number, y: item.transform[5] as number }]
            : [],
        ),
      });
    }
    return pages;
  } finally {
    await task.destroy();
  }
}
