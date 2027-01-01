import {
  validateAIWelcomeRequest,
  validateAIWelcomeResponse
} from '../../../src/core/ai-welcome.js';

const allowedOrigins = new Set([
  'https://jenniferotele.github.io',
  'http://localhost:4173',
  'http://127.0.0.1:4173'
]);
const responseHeaders = origin => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'Vary': 'Origin'
});
const json = (body, status, origin) =>
  new Response(JSON.stringify(body), { status, headers: responseHeaders(origin) });

Deno.serve(async request => {
  const origin = request.headers.get('origin') || '';
  if (!allowedOrigins.has(origin)) return new Response('Forbidden', { status: 403 });
  if (request.method === 'OPTIONS') return new Response('ok', { headers: responseHeaders(origin) });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin);
  if (!request.headers.get('authorization')) return json({ error: 'Sign-in required' }, 401, origin);

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  const model = Deno.env.get('OPENAI_MODEL') || 'gpt-4.1-mini';
  if (!apiKey) return json({ error: 'AI service is not configured' }, 503, origin);

  let payload;
  try {
    const body = await request.text();
    if (body.length > 4096) return json({ error: 'Request is too large' }, 413, origin);
    payload = validateAIWelcomeRequest(JSON.parse(body));
  } catch {
    return json({ error: 'Invalid AI welcome request' }, 400, origin);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        max_completion_tokens: 550,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'Write a warm, concise five-part welcome for Divinity Sync using only the supplied structured preferences, including the selected aesthetic and palette. Return only a JSON object with string fields trust, opener, insight, focus, and closing. Do not infer hidden traits, make diagnoses, give therapy or medical advice, claim confidentiality, or invent personal history. Keep each field to 1-2 sentences and respect the requested tone.'
          },
          { role: 'user', content: JSON.stringify(payload) }
        ]
      })
    });

    if (!upstream.ok) {
      console.error('OpenAI Psyche welcome request failed with status:', upstream.status);
      return json({ error: 'AI welcome generation is temporarily unavailable' }, 502, origin);
    }

    const completion = await upstream.json();
    const content = completion.choices?.[0]?.message?.content;
    if (typeof content !== 'string') {
      return json({ error: 'AI returned an invalid welcome' }, 502, origin);
    }
    let welcome;
    try {
      welcome = validateAIWelcomeResponse(JSON.parse(content));
    } catch {
      return json({ error: 'AI returned an invalid welcome' }, 502, origin);
    }
    return json({ welcome }, 200, origin);
  } catch (error) {
    console.error('OpenAI Psyche welcome request failed:', error.name === 'AbortError' ? 'timeout' : 'network error');
    return json({ error: 'AI welcome generation is temporarily unavailable' }, 502, origin);
  } finally {
    clearTimeout(timeout);
  }
});
