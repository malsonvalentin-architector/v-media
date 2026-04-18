/**
 * POST /api/ai/draft
 *
 * Generates a channel-specific draft from a master record.
 * Channel-aware tone-of-voice, length limits, hashtags, CTA.
 *
 * Body: { master: MasterRecord, channel: string, opts?: { regen?: bool } }
 */

const CHANNEL_BRIEFS = {
  Telegram: {
    length: '400-600 chars',
    tone: 'punchy, editorial, emoji allowed at start only',
    rules: [
      'Lead with urgency marker if urgency<=2.',
      'One short paragraph + single CTA.',
      'Always include embargo line if embargo is set.',
      'Max 3 hashtags at the end.',
    ],
  },
  Instagram: {
    length: '250-350 chars for caption, plus 3 story bullets',
    tone: 'visual, emotional, aspirational',
    rules: [
      'Caption opens with a scene, not a fact.',
      'Include 5-7 hashtags, mix of brand + category + location.',
      'CTA: "link in bio" or "swipe up" style.',
    ],
  },
  WhatsApp: {
    length: '300-400 chars',
    tone: 'personal, formal-warm, addressed to individual client',
    rules: [
      'Start with personal salutation placeholder [Client first name].',
      'Mention price only if commercial_importance=5 AND master says so.',
      'End with a specific invitation (private viewing, boutique).',
    ],
  },
  Email: {
    length: '600-900 chars body',
    tone: 'editorial, refined, slightly formal',
    rules: [
      'Generate Subject line + body.',
      'Position in weekly digest inferred from urgency & commercial_importance.',
      'End with "Viled Media" signature.',
    ],
  },
  'Viled Media Journal': {
    length: 'long-form outline 1200-1800 words target',
    tone: 'journalistic, archival-aware',
    rules: [
      'Produce an ordered outline with 5-7 section headers.',
      'Suggest archival cross-references explicitly.',
      'Flag any field in the master that is missing for the story.',
    ],
  },
};

const BASE_SYSTEM = `You are the AI editor of Viled Media Hub.
Brand voice: precise, understated, editorial. Never clickbait.
Russian-language output unless master.market_city excludes RU-speaking cities.
Luxury vocabulary (provenance, savoir-faire, caliber, reference) used sparingly.
Never invent prices, embargo dates, or quotes not in the master record.`;

export async function onRequestPost({ request, env }) {
  try {
    const { master, channel, opts = {} } = await request.json();

    if (!env.ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({ error: 'ANTHROPIC_API_KEY not configured', mode: 'demo_fallback' }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const brief = CHANNEL_BRIEFS[channel];
    if (!brief) {
      return new Response(JSON.stringify({ error: 'unknown_channel', channel }), {
        status: 400, headers: { 'Content-Type': 'application/json' },
      });
    }

    const userPrompt = [
      `Channel: ${channel}`,
      `Target length: ${brief.length}`,
      `Tone: ${brief.tone}`,
      `Rules:`,
      ...brief.rules.map(r => `- ${r}`),
      '',
      `Master record:`,
      '```json',
      JSON.stringify(master, null, 2),
      '```',
      '',
      opts.regen ? 'Produce a second-variant draft (different angle from the first).' : 'Produce the primary draft.',
      '',
      `Return JSON:`,
      `{ "body": "…", "length_info": "…", "hashtags": "…optional…", "cta": "…optional…" }`,
    ].join('\n');

    const apiResp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 1000,
        system: BASE_SYSTEM,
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
    const m = text.match(/\{[\s\S]*\}/);
    const parsed = m ? JSON.parse(m[0]) : { body: text, length_info: '' };

    return new Response(JSON.stringify(parsed), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'server_error', message: String(e) }), {
      status: 500, headers: { 'Content-Type': 'application/json' },
    });
  }
}
