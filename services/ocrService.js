const OCR_SPACE_API_KEY = process.env.OCR_SPACE_API_KEY;
const OCR_SPACE_API_URL = process.env.OCR_SPACE_API_URL || 'https://api.ocr.space/parse/image';

async function extractTextFromImage(buffer, mimeType = 'image/png') {
  if (!OCR_SPACE_API_KEY) {
    throw new Error('OCR_SPACE_API_KEY is not configured. Add it to your .env file to enable image OCR.');
  }

  const base64Image = `data:${mimeType};base64,${buffer.toString('base64')}`;

  const formData = new FormData();
  formData.append('apikey', OCR_SPACE_API_KEY);
  formData.append('base64Image', base64Image);
  formData.append('language', 'eng');
  formData.append('isOverlayRequired', 'false');
  formData.append('detectOrientation', 'true');
  formData.append('scale', 'true');

  const response = await fetch(OCR_SPACE_API_URL, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`OCR.space API error: ${response.status} ${response.statusText}`);
  }

  const result = await response.json();

  if (result.IsErroredOnProcessing) {
    throw new Error(result.ErrorMessage?.[0] || 'OCR.space failed to process the image.');
  }

  if (!result.ParsedResults || result.ParsedResults.length === 0) {
    return '';
  }

  return result.ParsedResults.map((r) => r.ParsedText).join('\n').trim();
}

module.exports = { extractTextFromImage };
