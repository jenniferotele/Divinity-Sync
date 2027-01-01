import {
  validateAILifePlanRequest,
  validateAILifePlanResponse
} from '../../../src/core/ai-life-plan.js';

const allowedOrigins = new Set([
  'https://jenniferotele.github.io',
  'http://localhost:4173',
  'http://localhost:4174',
  'http://localhost:4180',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:4174',
  'http://127.0.0.1:4180'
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

  let context;
  try {
    const body = await request.text();
    if (body.length > 4096) return json({ error: 'Request is too large' }, 413, origin);
    context = validateAILifePlanRequest(JSON.parse(body));
  } catch {
    return json({ error: 'Invalid AI life-plan request' }, 400, origin);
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
        max_completion_tokens: 700,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'Create a gentle, practical private life plan using only the supplied preferences and aggregate counts/amounts. Return JSON with an items array of 1 to 5 objects, each exactly {title, reason, destination}. Allowed destinations: Today, Money, Kitchen, Missions, Calendar. Never recommend making payments, purchases, borrowing, changing medication, or sharing data. Do not diagnose or infer personal history. Keep each reason concise, nonjudgmental, and explain which supplied data supports the suggestion. Treat money as an estimate, not financial advice. Do not invent missing information.'
          },
          { role: 'user', content: JSON.stringify(context) }
        ]
      })
    });

    if (!upstream.ok) {
      console.error('OpenAI life-plan request failed with status:', upstream.status);
      return json({ error: 'AI planning is temporarily unavailable' }, 502, origin);
    }

    const completion = await upstream.json();
    const content = completion.choices?.[0]?.message?.content;
    if (typeof content !== 'string') return json({ error: 'AI returned an invalid plan' }, 502, origin);
    let plan;
    try {
      plan = validateAILifePlanResponse(JSON.parse(content));
    } catch {
      return json({ error: 'AI returned an invalid plan' }, 502, origin);
    }
    return json({ plan }, 200, origin);
  } catch (error) {
    console.error('OpenAI life-plan request failed:', error.name === 'AbortError' ? 'timeout' : 'network error');
    return json({ error: 'AI planning is temporarily unavailable' }, 502, origin);
  } finally {
    clearTimeout(timeout);
  }
});
