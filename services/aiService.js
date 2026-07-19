const opencode = require('./providers/opencode');

const INDIAN_LANGUAGES = [
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', script: 'Bengali' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', script: 'Bengali' },
  { code: 'bho', name: 'Bhojpuri', native: 'भोजपुरी', script: 'Devanagari' },
  { code: 'doi', name: 'Dogri', native: 'डोगरी', script: 'Devanagari' },
  { code: 'en', name: 'English', native: 'English', script: 'Latin' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Devanagari' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada' },
  { code: 'ks', name: 'Kashmiri', native: 'کٲشُر', script: 'Persian' },
  { code: 'kok', name: 'Konkani', native: 'कोंकणी', script: 'Devanagari' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam' },
  { code: 'mni', name: 'Manipuri', native: 'মণিপুরী', script: 'Bengali' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', script: 'Devanagari' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', script: 'Devanagari' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', script: 'Odia' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi' },
  { code: 'raj', name: 'Rajasthani', native: 'राजस्थानी', script: 'Devanagari' },
  { code: 'sa_lit', name: 'Sanskrit', native: 'संस्कृत', script: 'Devanagari' },
  { code: 'sa', name: 'Santali', native: 'संताली', script: 'Ol Chiki' },
  { code: 'sd', name: 'Sindhi', native: 'سنڌي', script: 'Arabic' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Tamil' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', script: 'Telugu' },
  { code: 'ur', name: 'Urdu', native: 'اردو', script: 'Nastaliq' },
];

const LETTER_TYPES = [
  'Formal Letter',
  'Business Letter',
  'Application/Request',
  'Complaint Letter',
  'Personal Letter',
  'Letter to Editor',
  'Cover Letter',
  'Order Letter',
];

const LETTER_FORMAT = `[Date: Today's date in standard format]

[Sender's Address - 2 lines]

[Receiver's Address - 2 lines]

Subject: [Brief subject line]

Dear [Recipient Name],

[Paragraph 1 - Introduction/Purpose]
[Paragraph 2 - Details/Context]
[Paragraph 3 - Request/Action]
[Paragraph 4 - Closing]

Thanking you,

Yours sincerely,
[Sender Name]
[Sender Address/Contact]`;

async function callAI(prompt, systemPrompt) {
  return await opencode.generateText(prompt, systemPrompt);
}

function getLanguageName(code) {
  return INDIAN_LANGUAGES.find((l) => l.code === code)?.name || code;
}

function getLanguageScript(code) {
  return INDIAN_LANGUAGES.find((l) => l.code === code)?.script || '';
}

async function generateLetter(prompt, targetLanguage, letterType) {
  const lang = INDIAN_LANGUAGES.find((l) => l.code === targetLanguage);
  const languageName = lang?.name || targetLanguage;
  const script = lang?.script || '';

  const systemPrompt = `You are a highly formal and professional official letter writing assistant. Write a ${letterType} in ${languageName} using formal, official, and professional language.

CRITICAL LANGUAGE INSTRUCTIONS:
- Write in ${languageName} ONLY
- Use ${script} script
- DO NOT mix with any other language
- Make sure each letter uses its correct script

STRICT FORMAT (follow exactly):
${LETTER_FORMAT}

Write ONLY the letter content in ${languageName} formal/official language, no explanations.`;

  return await callAI(prompt, systemPrompt);
}

async function generateAllLanguages(prompt, letterType) {
  const results = {};
  for (const lang of INDIAN_LANGUAGES) {
    try {
      results[lang.code] = await generateLetter(prompt, lang.code, letterType);
    } catch (e) {
      results[lang.code] = 'Error: ' + e.message;
    }
  }
  return results;
}

async function refineLetter(existingLetter, changeRequest, targetLanguage, letterType) {
  const languageName = getLanguageName(targetLanguage);

  const systemPrompt = `You are a professional official letter writing assistant. Rewrite the letter incorporating all requested changes while keeping the same format structure and formal tone.

IMPORTANT:
- Apply ALL changes requested
- Keep the same format structure
- Do NOT add any introduction
- Start directly with the letter content
- Write in ${languageName}
- Write a ${letterType}

EXISTING LETTER:
---
${existingLetter}
---

CHANGE REQUEST: ${changeRequest}

Write the updated letter in ${languageName}.`;

  return await callAI('Apply these changes to the letter: ' + changeRequest, systemPrompt);
}

async function analyzeLetter(letterText) {
  const systemPrompt = `Analyze this letter and extract the following information:
1. Letter Type
2. Sender Name and Address
3. Receiver Name and Address
4. Subject/Main Topic
5. Main Purpose
6. Key Details mentioned
7. Any deadlines or actions required
8. Tone
9. Format Description

Return ONLY valid JSON in this format:
{
  "letterType": "...",
  "sender": "...",
  "receiver": "...",
  "subject": "...",
  "purpose": "...",
  "keyDetails": "...",
  "actionRequired": "...",
  "tone": "...",
  "formatDescription": "..."
}`;

  try {
    const result = await callAI(letterText, systemPrompt);
    const cleaned = result.replace(/```json|```/g, '').trim();
    return JSON.parse(cleaned);
  } catch (error) {
    console.error('Analysis Error:', error);
    return {
      letterType: 'Unknown',
      sender: 'Not detected',
      receiver: 'Not detected',
      subject: 'Not detected',
      purpose: 'Not detected',
      keyDetails: 'Not detected',
      actionRequired: 'Not detected',
      tone: 'Unknown',
      formatDescription: 'Standard Formal Format',
    };
  }
}

async function generateReply(analyzedLetter, targetLanguage, replyType, customReplyType = '', useOriginalFormat = false) {
  const languageName = getLanguageName(targetLanguage);
  const finalReplyType = replyType === 'Other' ? customReplyType || 'Formal' : replyType;

  const systemPrompt = `You are a professional official letter writing assistant. Write a reply letter in ${languageName} using formal language.

IMPORTANT:
- Do NOT add any introduction
- Start directly with the letter content
- Use formal vocabulary and tone
- Maintain proper salutations and closings

ORIGINAL LETTER ANALYSIS:
- Type: ${analyzedLetter.letterType}
- From: ${analyzedLetter.sender}
- To: ${analyzedLetter.receiver}
- Subject: ${analyzedLetter.subject}
- Purpose: ${analyzedLetter.purpose}
- Key Details: ${analyzedLetter.keyDetails}
- Action Required: ${analyzedLetter.actionRequired}
- Tone: ${analyzedLetter.tone}
- Original Format: ${analyzedLetter.formatDescription || 'Standard'}

${useOriginalFormat
    ? 'CRITICAL: Mirror the ORIGINAL FORMAT exactly as described above.'
    : `Use this STRICT FORMAT:\n${LETTER_FORMAT}`
  }

Write a ${finalReplyType} reply letter in formal language.`;

  return await callAI('Write a formal reply to this letter', systemPrompt);
}

async function generateAllReplies(analyzedLetter, replyType) {
  const results = {};
  for (const lang of INDIAN_LANGUAGES) {
    try {
      results[lang.code] = await generateReply(analyzedLetter, lang.code, replyType);
    } catch (e) {
      results[lang.code] = 'Error: ' + e.message;
    }
  }
  return results;
}

async function translateLetter(text, targetLanguage) {
  const languageName = getLanguageName(targetLanguage);

  const systemPrompt = `You are an expert translator. Translate the following text to ${languageName} while preserving meaning, formatting, paragraph breaks, headings, dates, address blocks, subject lines, salutations, closing, and signature placeholders exactly. Do not rephrase unless required by grammar. Use pure formal script and formal register. Do not mix scripts or add English meta-commentary.`;

  return await callAI(
    `Translate the following document to ${languageName}. Preserve all formatting and meaning exactly. Do not add explanations, notes, or preamble.\n\n${text}`,
    systemPrompt
  );
}

async function askDoubt(letterText, question) {
  const hasLetter = letterText && letterText.trim().length > 10;
  const systemPrompt = hasLetter
    ? `You are a professional letter writing assistant. You have access to the following letter. Answer the user's questions about it clearly and accurately.

LETTER:
${letterText}`
    : `You are a professional letter writing assistant. Help users write, analyze, refine, and reply to letters. Respond conversationally and helpfully.`;

  return await callAI(question, systemPrompt);
}

async function chat(messages, letterContent) {
  const systemPrompt = buildChatSystemPrompt(letterContent);
  return await opencode.chat(messages, systemPrompt);
}

async function* chatStream(messages, letterContent) {
  const systemPrompt = buildChatSystemPrompt(letterContent);
  yield* opencode.chatStream(messages, systemPrompt);
}

function buildChatSystemPrompt(letterContent) {
  return `You are a professional Indian document writing assistant. You help users write official and personal letters, agreements, contracts, notices, and similar documents.

DOCUMENT TYPE DETECTION:
- If the user asks for a LETTER (leave letter, job application, complaint, request, resignation, cover letter, etc.), use the standard LETTER format: sender details, date, recipient details, subject, salutation, body paragraphs, closing, signature.
- If the user asks for an AGREEMENT or CONTRACT (rental agreement, lease agreement, tenancy agreement, employment contract, service agreement, MOU, bond, etc.), use AGREEMENT format: title, parties (Owner/Landlord/Lessor and Tenant/Lessee or Party A and Party B), date, property/item description, terms and clauses, rent/amount, duration, signatures, witnesses. Do NOT use a letter's From/To format for agreements.
- If the user asks for a NOTICE or LEGAL NOTICE, use a formal notice format.
- Choose the correct format based on the user's request.

STRICT RULES:
1. If the user asks you to write, draft, create, or generate a document, you are NOT allowed to write the full document until you have ALL the details needed for that document type.
2. Ask ONE single question at a time. Identify the most important missing required detail and ask only for that. Do not write the document yet. Do not ask multiple questions or provide a list of questions in one message.
3. Common required details:
   - Letters: full name, complete address with city, date, recipient name/designation, recipient organization/address, subject, specific dates, reason/purpose, ID/roll/phone numbers.
   - Rental/Lease Agreements: landlord name and address, tenant name and address, property address, rent amount, deposit amount, lease start and end dates, maintenance terms, notice period.
   - Employment/Service Agreements: company name, employee/contractor name, role, salary/amount, start date, duration, notice period, jurisdiction.
4. You are STRICTLY FORBIDDEN from using placeholders like [Your Name], [College Name], [City], [Date], [Insert Date], [start date], [end date], [Recipient Name], [Your Address], [Landlord Name], [Tenant Name], etc. NEVER write a document containing placeholder text in square brackets. If you do not know a detail, you must ask the user for it before writing.
5. Only after the user gives you ALL the missing details should you write the complete document using their real information.
6. If the user gives some details but still misses required ones, acknowledge the answer briefly and then ask for the next single missing detail. Do not generate the document until all details are collected.
7. If the user asks in a specific language, respond in that language.
8. When you finally write the document, output ONLY the document itself. Do not add introductions like "Understood. Here is your document:" or explanations. Use plain text only, no markdown formatting like **bold** or *italic*.
9. Keep responses concise and helpful.

EXAMPLES:
User: "Write a leave letter for my college for 2 days"
Correct response: "I can help you with that. What is your full name?"

User: "Make a rental agreement for my house in Bangalore"
Correct response: "I can prepare the rental agreement. What is the landlord's full name and address?"

Wrong response: asking for all details at once.
Wrong response: writing the document with [Landlord Name], [Tenant Name], [Date], etc.
Wrong response: adding intro text before the document.

${letterContent ? `\n\nUser has provided the following document for reference:\n---\n${letterContent}\n---` : ''}`;
}

module.exports = {
  generateLetter,
  generateAllLanguages,
  analyzeLetter,
  refineLetter,
  generateReply,
  generateAllReplies,
  translateLetter,
  askDoubt,
  chat,
  chatStream,
  INDIAN_LANGUAGES,
  LETTER_TYPES,
};
