/**
 * POST /api/ai/ingest
 *
 * Accepts a raw intake payload, asks Claude to parse it into
 * a Viled Hub master record (46-field schema), and returns JSON.
 *
 * Secret required (set in Cloudflare Pages → Settings → Env vars):
 *   ANTHROPIC_API_KEY
 *
 * Until the key is present, the function falls back to returning
 * a clear 503 so the client stays in demo mode.
 */

const SYSTEM_PROMPT = `You are the AI editor of Viled Media Hub — an internal operating system
for a luxury jewelry & watches media group covering Cartier, Van Cleef & Arpels,
Chopard, Audemars Piguet, Bulgari, Graff and related brands.

Your task: convert a raw intake item (a file description, a URL, or free text)
into a STRUCTURED master record following the 46-field schema:

Return ONLY valid JSON matching this shape:
{
  "title": "string, concise, brand-first",
  "summary": "1-3 sentences, editorial tone",
  "information_type": "product_launch|event|editorial_feature|crisis|commercial_offer|archive|other",
  "brand": ["Brand Name"],
  "category": ["Jewelry"|"Watches"|"Accessories"],
  "market_city": ["Almaty"|"Astana"|...],
  "urgency": 1|2|3|4|5,
  "commercial_importance": 1-5,
  "image_importance": 1-5,
  "combined_score": 1-5,
  "content_layer_primary": "Brand|Commerce|Editorial|Authority|Internal",
  "embargo": "date string or null",
  "entities": ["string"],
  "duplicate_check": {"status":"clean|near_dup", "match":"id or null", "score":0-1},
  "ai_confidence": 0-100,
  "requires_review": true|false
}

Rules:
- urgency=1 only for crisis/legal/image-risk. Default for launches is 2.
- commercial_importance 5 only for flagship launches or VIP-only drops.
- content_layer_primary: crises → Authority; launches → Commerce; features → Editorial.
- ai_confidence must reflect ambiguity (lower when brand/date unclear).
- requires_review=true whenever urgency=1 OR ai_confidence<78.
- Never invent prices or dates not present in the input.`;

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const raw = body?.raw;

    if (!env.ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'ANTHROPIC_API_KEY not configured', mode: 'demo_fallback' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const userPrompt = buildUserPrompt(raw);

    const apiResp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 1200,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!apiResp.ok) {
      const errText = await apiResp.text();
      return new Response(
        JSON.stringify({ error: 'anthropic_error', status: apiResp.status, detail: errText }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const data = await apiResp.json();
    const text = data?.content?.[0]?.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    // Stamp with a fresh master id
    const masterId = `VH-${todayId()}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const master = {
      id: masterId,
      source_reliability: 88,
      ...parsed,
      raw_ref: raw?.id,
    };

    return new Response(JSON.stringify(master), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'server_error', message: String(e) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

function buildUserPrompt(raw) {
  if (!raw) return 'No payload.';
  const lines = [
    `Raw intake item (${raw.kind}):`,
    `- id: ${raw.id}`,
    raw.name ? `- name: ${raw.name}` : null,
    raw.mime ? `- mime: ${raw.mime}` : null,
    raw.url  ? `- url: ${raw.url}`   : null,
    raw.text ? `- text: """\n${raw.text}\n"""` : null,
    '',
    'Parse into the master record JSON per the system prompt. Return JSON only.',
  ].filter(Boolean);
  return lines.join('\n');
}

function todayId() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}
