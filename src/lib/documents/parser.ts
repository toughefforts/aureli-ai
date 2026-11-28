export interface ParsedDocumentResult {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  pageCount?: number;
  sheetNames?: string[];
  isImage?: boolean;
  base64Data?: string;
  summary?: string;
}

/**
 * Robust server-side document parsing and structural extraction.
 * Supports PDF, DOCX, XLSX/XLS/CSV, JSON, Markdown, Code, and Images.
 * Uses lazy dynamic loading for specialized parser dependencies.
 */
export async function parseDocumentBuffer(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<ParsedDocumentResult> {
  const ext = filename.split('.').pop()?.toLowerCase() || '';

  // 1. PDF
  if (ext === 'pdf' || mimeType === 'application/pdf') {
    let parser: any = null;
    try {
      const pdfModule = await import('pdf-parse');
      const PDFParseClass = pdfModule.PDFParse || (pdfModule as any).default?.PDFParse || (pdfModule as any).default || pdfModule;
      parser = new PDFParseClass({ data: buffer });
      const textResult = await parser.getText();
      const text = textResult.text?.trim() || '';
      const totalPages = textResult.total || 1;

      return {
        filename,
        mimeType: 'application/pdf',
        sizeBytes: buffer.length,
        extractedText: text || 'No selectable text found in PDF document (may contain scanned images).',
        pageCount: totalPages,
        summary: `PDF Document (${totalPages} page${totalPages > 1 ? 's' : ''}, ${text.length} chars)`,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'PDF extraction error';
      return {
        filename,
        mimeType: 'application/pdf',
        sizeBytes: buffer.length,
        extractedText: `Error parsing PDF: ${msg}`,
      };
    } finally {
      if (parser && typeof parser.destroy === 'function') {
        try {
          await parser.destroy();
        } catch {}
      }
    }
  }

  // 2. Word (.docx)
  if (ext === 'docx' || mimeType.includes('wordprocessingml')) {
    try {
      const mammothModule = await import('mammoth');
      const mammoth = (mammothModule as any).default || mammothModule;
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value?.trim() || '';
      return {
        filename,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: buffer.length,
        extractedText: text,
        summary: `Word Document (${text.length} chars)`,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'DOCX extraction error';
      return {
        filename,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: buffer.length,
        extractedText: `Error parsing DOCX: ${msg}`,
      };
    }
  }

  // 3. Excel (.xlsx, .xls) and CSV
  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv' || mimeType.includes('spreadsheet') || mimeType.includes('csv')) {
    try {
      const xlsxModule = await import('xlsx');
      const XLSX = (xlsxModule as any).default || xlsxModule;
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetTexts: string[] = [];

      for (const sheetName of workbook.SheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        const csvContent = XLSX.utils.sheet_to_csv(worksheet);
        if (csvContent.trim()) {
          sheetTexts.push(`--- Sheet: ${sheetName} ---\n${csvContent.trim()}`);
        }
      }

      const combined = sheetTexts.join('\n\n');
      return {
        filename,
        mimeType: ext === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        sizeBytes: buffer.length,
        sheetNames: workbook.SheetNames,
        extractedText: combined,
        summary: `Spreadsheet (${workbook.SheetNames.length} sheet${workbook.SheetNames.length > 1 ? 's' : ''}: ${workbook.SheetNames.join(', ')})`,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Excel extraction error';
      return {
        filename,
        mimeType: 'text/csv',
        sizeBytes: buffer.length,
        extractedText: `Error parsing Spreadsheet: ${msg}`,
      };
    }
  }

  // 4. Images (Vision multimodal analysis)
  if (
    mimeType.startsWith('image/') ||
    ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)
  ) {
    const base64Data = buffer.toString('base64');
    const actualMime = mimeType.startsWith('image/') ? mimeType : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    return {
      filename,
      mimeType: actualMime,
      sizeBytes: buffer.length,
      isImage: true,
      base64Data,
      extractedText: `[Image: ${filename} (${(buffer.length / 1024).toFixed(1)} KB)]`,
      summary: `Image Asset (${(buffer.length / 1024).toFixed(1)} KB)`,
    };
  }

  // 5. Code, Markdown, JSON, Plain Text
  const rawUtf8 = buffer.toString('utf-8');
  return {
    filename,
    mimeType: mimeType || 'text/plain',
    sizeBytes: buffer.length,
    extractedText: rawUtf8,
    summary: `Text/Code File (${rawUtf8.length} chars)`,
  };
}
