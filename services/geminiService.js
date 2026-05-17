const { GoogleGenerativeAI } = require('@google/generative-ai');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';
const MINIMAX_BASE_URL = 'https://api.minimax.chat/v1/text/chatcompletion_v2';

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || '';
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

const genAI = GEMINI_API_KEY ? new GoogleGenerativeAI(GEMINI_API_KEY) : null;

const INDIAN_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Devanagari' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', script: 'Bengali' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', script: 'Telugu script - ఆ ఇ ఈ ఊ ఋ ತ ವ ಶ' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', script: 'Devanagari' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Tamil - ஆ ஐ ஒ வ' },
  { code: 'ur', name: 'Urdu', native: 'اردو', script: 'Nastaliq' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada script - ಕ ಖ ಗ ಘ ಙ ಚ ಛ ಜ ತ ದ ಧ ನ ಪ ಬ ಭ ಮ ಯ ರ ಲ ವ ಶ ಷ ಸ ಹ - NOT Telugu!' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', script: 'Bengali' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', script: 'Odia' },
  { code: 'raj', name: 'Rajasthani', native: 'राजस्थानी', script: 'Devanagari' },
  { code: 'bho', name: 'Bhojpuri', native: 'भोजपुरी', script: 'Devanagari' },
  { code: 'sd', name: 'Sindhi', native: 'سنڌي', script: 'Arabic' },
  { code: 'ne', name: 'Nepali', native: 'नेपाली', script: 'Devanagari' },
  { code: 'kok', name: 'Konkani', native: 'कोंकणी', script: 'Devanagari' },
  { code: 'doi', name: 'Dogri', native: 'डोगरी', script: 'Devanagari' },
  { code: 'sa', name: 'Santali', native: 'संताली', script: 'Ol Chiki' },
  { code: 'ks', name: 'Kashmiri', native: 'کٲشُر', script: 'Persian' },
  { code: 'mni', name: 'Manipuri', native: 'মণিপুরী', script: 'Bengali' },
  { code: 'sa_lit', name: 'Sanskrit', native: 'संस्कृत', script: 'Devanagari' },
];

async function callGemini(prompt, systemPrompt) {
  if (!genAI) {
    throw new Error('Gemini API key not configured');
  }
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash', apiVersion: 'v1' });
    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: systemPrompt + '\n\n' + prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2000,
      },
    });
    return result.response.text();
  } catch (error) {
    console.error('Gemini API Error:', error.message);
    throw error;
  }
}

async function callGroq(prompt, systemPrompt) {
  if (!GROQ_API_KEY) {
    throw new Error('Groq API key not configured');
  }
  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Groq API failed');
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || '';
  } catch (error) {
    console.error('Groq API Error:', error.message);
    throw error;
  }
}

async function callMinimax(prompt, systemPrompt) {
  if (!MINIMAX_API_KEY) {
    throw new Error('Minimax API key not configured');
  }
  try {
    const response = await fetch(MINIMAX_BASE_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${MINIMAX_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'abab6.5s-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    const data = await response.json();
    
    if (!response.ok || data.base_resp?.status_code !== 0) {
      throw new Error(data.base_resp?.status_msg || 'Minimax API failed');
    }

    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    console.error('Minimax API Error:', error.message);
    throw error;
  }
}

async function callOpenRouter(prompt, systemPrompt) {
  if (!OPENROUTER_API_KEY) {
    throw new Error('OpenRouter API key not configured');
  }
  try {
    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'WriteYourLetter',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-001',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error?.message || 'OpenRouter API failed');
    }

    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    console.error('OpenRouter API Error:', error.message);
    throw error;
  }
}

async function callWithFallback(prompt, systemPrompt, operation = 'generate') {
  const maxRetries = 3;
  const retryDelay = 3000;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt}/${maxRetries}: Trying Gemini API...`);
      return await callGemini(prompt, systemPrompt);
    } catch (error) {
      const isRateLimit = error.status === 429 || error.message?.includes('429');
      
      if (attempt === maxRetries || !isRateLimit) {
        console.log('Falling back to OpenRouter...');
        try {
          return await callOpenRouter(prompt, systemPrompt);
        } catch (openRouterError) {
          console.log('Falling back to Groq...');
          try {
            return await callGroq(prompt, systemPrompt);
          } catch (groqError) {
            throw new Error(`All AI providers failed. Gemini: ${error.message}, OpenRouter: ${openRouterError.message}, Groq: ${groqError.message}`);
          }
        }
      }
      
      console.log(`Rate limited. Waiting ${retryDelay}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }
}

function getLanguageName(code) {
  return INDIAN_LANGUAGES.find(l => l.code === code)?.name || code;
}

const LETTER_FORMAT = `[Date: Today's date in standard format]

[Sender's Address - 2 lines]

[Receiver's Address - 2 lines]

Subject: [Brief subject line]

Dear [Recipient Name],

[Paragraph 1 - Introduction/Purpose - clearly state why you are writing]
[Paragraph 2 - Details/Context - provide necessary information]
[Paragraph 3 - Request/Action - what you want done]
[Paragraph 4 - Closing - polite closing]

Thanking you,

Yours sincerely,
[Sender Name]
[Sender Address/Contact]`;

async function generateLetter(prompt, targetLanguage, letterType) {
  const lang = INDIAN_LANGUAGES.find(l => l.code === targetLanguage);
  const languageName = lang?.name || targetLanguage;
  const script = lang?.script || '';
  
  const systemPrompt = `You are a highly formal and professional official letter writing assistant. Write a ${letterType} in ${languageName} using formal, official, and professional language.

CRITICAL LANGUAGE INSTRUCTIONS:
- Write in ${languageName} ONLY
- Use ${script} script
- DO NOT mix with any other language (especially NOT Telugu when writing Kannada, NOT Kannada when writing Telugu)
- For Kannada: use ಕ ಖ ಗ ಘ ಙ ಚ ಛ ಜ ತ ದ ಧ ನ ಪ ಬ ಭ ಮ ಯ ರ ಲ ವ ಶ ಷ ಸ ಹ - these are Kannada letters, NOT Telugu!
- For Telugu: use ఆ ఇ ఈ ఊ ఋ - these are Telugu letters, NOT Kannada!
- Make sure each letter uses its correct script

IMPORTANT:
- Use formal vocabulary and formal grammatical structures
- Avoid casual, colloquial, or informal words
- Use official/ceremonial phrases like "I am writing to respectfully inform", "I kindly request", "I humbly solicit", "With reference to", etc.
- Maintain a professional, dignified tone throughout
- Use proper salutations and formal closings

STRICT FORMAT (follow exactly, use this structure):
${LETTER_FORMAT}

Write ONLY the letter content in ${languageName} formal/official language, no explanations.`;

  return await callWithFallback(prompt, systemPrompt, 'generate');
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

async function analyzeLetter(letterText) {
  const systemPrompt = `Analyze this letter and extract the following information:
  1. Letter Type (Complaint, Request, Inquiry, Formal, Business, etc.)
  2. Sender Name and Address
  3. Receiver Name and Address
  4. Subject/Main Topic
  5. Main Purpose (what does the sender want?)
  6. Key Details mentioned
  7. Any deadlines or actions required
  8. Tone (Formal, Urgent, Polite, Aggressive, etc.)
  
  Return in this JSON format:
  {
    "letterType": "...",
    "sender": "...",
    "receiver": "...",
    "subject": "...",
    "purpose": "...",
    "keyDetails": "...",
    "actionRequired": "...",
    "tone": "..."
  }
  
  Return ONLY valid JSON, no other text.`;

  try {
    const result = await callWithFallback(letterText, systemPrompt, 'analyze');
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
      tone: 'Unknown'
    };
  }
}

async function generateReply(analyzedLetter, targetLanguage, replyType, customReplyType = '') {
  const languageName = getLanguageName(targetLanguage);
  
  const finalReplyType = replyType === 'Other' ? customReplyType || 'Formal' : replyType;
  
  const systemPrompt = `You are a highly formal and professional official letter writing assistant. Write a reply letter in ${languageName} using formal, official, and professional language.

IMPORTANT:
- Do NOT add any introduction like "Certainly!", "Here is", "Certainly! Here's a formal..." or any similar prefix
- Start directly with the letter content - just the letter itself, no extra commentary
- Use formal vocabulary and formal grammatical structures
- Avoid casual, colloquial, or informal words
- Use official/ceremonial phrases like "I am writing to respectfully acknowledge", "We wish to inform", "With reference to your letter", etc.
- Maintain a professional, dignified tone throughout
- Use proper salutations and formal closings

ORIGINAL LETTER ANALYSIS:
- Type: ${analyzedLetter.letterType}
- From: ${analyzedLetter.sender}
- To: ${analyzedLetter.receiver}
- Subject: ${analyzedLetter.subject}
- Purpose: ${analyzedLetter.purpose}
- Key Details: ${analyzedLetter.keyDetails}
- Action Required: ${analyzedLetter.actionRequired}
- Tone: ${analyzedLetter.tone}

Write a ${finalReplyType} reply letter in formal/official language in the same format structure.
  
  STRICT FORMAT:
  ${LETTER_FORMAT}`;

  try {
    return await callWithFallback('Write a formal reply to this letter', systemPrompt, 'reply');
  } catch (error) {
    console.error('Reply Generation Error:', error);
    throw error;
  }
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

async function askDoubt(letterText, question) {
  const systemPrompt = `Based on the following letter, answer the user's question about it.
  
  LETTER:
  ${letterText}
  
  Answer the question clearly and accurately. If the question cannot be answered from the letter, state that clearly.`;

  try {
    return await callWithFallback(question, systemPrompt, 'ask');
  } catch (error) {
    console.error('Ask Doubt Error:', error);
    throw error;
  }
}

module.exports = {
  generateLetter,
  generateAllLanguages,
  analyzeLetter,
  generateReply,
  generateAllReplies,
  askDoubt,
  INDIAN_LANGUAGES,
  LETTER_TYPES: [
    'Formal Letter',
    'Business Letter',
    'Application/Request',
    'Complaint Letter',
    'Personal Letter',
    'Letter to Editor',
    'Cover Letter',
    'Order Letter',
  ]
};