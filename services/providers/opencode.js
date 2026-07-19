const apiKey = process.env.OPENCODE_API_KEY;
const apiUrl = process.env.OPENCODE_API_URL || 'https://opencode.ai/zen/go/v1/chat/completions';
const defaultModel = process.env.OPENCODE_MODEL || 'minimax-m3';

function stripThinkTags(text) {
  if (!text) return text;
  // Remove <think>...</think> blocks including multiline content
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

async function readResponseBody(response) {
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { text, json };
}

function extractContent(data) {
  if (!data) return '';
  return (
    data.choices?.[0]?.delta?.content ||
    data.choices?.[0]?.message?.content ||
    data.output ||
    data.reply ||
    data.content ||
    ''
  );
}

async function makeRequest(messages, model = defaultModel, stream = false) {
  if (!apiKey) {
    throw new Error('OpenCode API key not configured');
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 4096,
      stream,
    }),
  });

  const { text, json } = await readResponseBody(response);

  if (!response.ok) {
    const errorMessage =
      json?.error?.message ||
      json?.message ||
      json?.detail ||
      text ||
      `OpenCode API failed (${response.status})`;
    throw new Error(`OpenCode API error (${apiUrl}): ${errorMessage}`);
  }

  if (!json && text) {
    throw new Error(`OpenCode API returned non-JSON from ${apiUrl}: ${text}`);
  }

  return { response, json, text };
}

async function generateText(prompt, systemPrompt, model = defaultModel) {
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: prompt },
  ];
  const { json } = await makeRequest(messages, model, false);
  return stripThinkTags(extractContent(json));
}

async function chat(messages, systemPrompt, model = defaultModel) {
  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];
  const { json } = await makeRequest(formattedMessages, model, false);
  return stripThinkTags(extractContent(json));
}

async function* chatStream(messages, systemPrompt, model = defaultModel) {
  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: formattedMessages,
      temperature: 0.7,
      max_tokens: 4096,
      stream: true,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    const errorMessage =
      json?.error?.message ||
      json?.message ||
      json?.detail ||
      text ||
      `OpenCode API failed (${response.status})`;
    throw new Error(`OpenCode API stream error (${apiUrl}): ${errorMessage}`);
  }

  if (!response.body) {
    throw new Error(`OpenCode API stream error: response body is empty`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.substring(6);
      if (data === '[DONE]') return;

      try {
        const parsed = JSON.parse(data);
        const delta = stripThinkTags(extractContent(parsed));
        if (delta) yield delta;
      } catch {
        // ignore malformed SSE lines
      }
    }
  }
}

module.exports = { generateText, chat, chatStream, stripThinkTags, isConfigured: () => Boolean(apiKey) };
