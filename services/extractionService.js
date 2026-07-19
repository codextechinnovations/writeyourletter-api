const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');
const { extractTextFromImage } = require('./ocrService');

async function extractTextFromPdf(buffer) {
  const parser = new PDFParse({ data: buffer });
  const result = await parser.getText();
  return result.text || '';
}

async function extractTextFromDocx(buffer) {
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

async function extractTextFromTxt(buffer) {
  return buffer.toString('utf-8');
}

async function extractText(file) {
  if (!file || !file.buffer) {
    throw new Error('No file provided');
  }

  const { buffer, originalname, mimetype } = file;
  const name = originalname.toLowerCase();

  // Text files
  if (mimetype.startsWith('text/') || ['.txt', '.csv', '.json', '.md'].some((ext) => name.endsWith(ext))) {
    return await extractTextFromTxt(buffer);
  }

  // Word documents
  if (mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || name.endsWith('.docx')) {
    return await extractTextFromDocx(buffer);
  }

  // Legacy Word
  if (mimetype === 'application/msword' || name.endsWith('.doc')) {
    const raw = buffer.toString('utf-8');
    return raw
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // PDF
  if (mimetype === 'application/pdf' || name.endsWith('.pdf')) {
    return await extractTextFromPdf(buffer);
  }

  // Images (OCR)
  if (mimetype.startsWith('image/')) {
    return await extractTextFromImage(buffer, mimetype);
  }

  throw new Error('Unsupported file type. Please upload PDF, DOCX, TXT, or image files.');
}

module.exports = {
  extractText,
  extractTextFromPdf,
  extractTextFromDocx,
};
