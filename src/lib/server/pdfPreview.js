import { PDFDocument } from 'pdf-lib';

/**
 * Reads total page count and extracts ONLY the single chosen Index/Preview page
 * as a standalone PDF buffer so non-purchased visitors never receive other pages.
 */
export async function extractIndexPreviewPdf(fullPdfBuffer, previewPageNumber = 1) {
  try {
    const srcDoc = await PDFDocument.load(fullPdfBuffer, { ignoreEncryption: false });
    const pageCount = srcDoc.getPageCount();
    if (pageCount < 1) {
      return { pageCount: 0, previewBuffer: null, extractedPage: 1 };
    }

    const safePageNum = Math.min(
      Math.max(1, parseInt(previewPageNumber, 10) || 1),
      pageCount
    );
    const previewDoc = await PDFDocument.create();
    const [copiedPage] = await previewDoc.copyPages(srcDoc, [safePageNum - 1]);
    previewDoc.addPage(copiedPage);
    previewDoc.setTitle('Index / Preview Page — Maa Akshara Publications');
    previewDoc.setSubject('Free Preview Page Only');

    const bytes = await previewDoc.save();
    return {
      pageCount,
      previewBuffer: Buffer.from(bytes),
      extractedPage: safePageNum,
    };
  } catch (err) {
    console.warn('[PDF Preview] Could not auto-extract preview page:', err.message);
    return { pageCount: 0, previewBuffer: null, extractedPage: 1 };
  }
}
