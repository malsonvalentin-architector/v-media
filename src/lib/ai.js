/**
 * AI layer for Viled Hub.
 *
 * Two modes:
 *   1. DEMO MODE (default) — realistic simulation. Works offline,
 *      no API key needed.
 *   2. REAL MODE — calls `/api/ai/*` endpoints backed by Claude
 *      Sonnet 4.5 (via Cloudflare Pages Functions).
 *
 * Mode can be changed at runtime via setAiMode() — UI has a toggle.
 * If REAL mode fails (missing key / 503 / network), we gracefully
 * fall back to DEMO for that single request, so the UI never breaks.
 */

const DEFAULT_MODE = import.meta.env.VITE_AI_MODE || 'demo';
let currentMode = (typeof localStorage !== 'undefined' && localStorage.getItem('viled.ai.mode')) || DEFAULT_MODE;

/**
 * Health check — asks the server if /api/* is live and the API key is present.
 * Returns { available: bool, reason: string, detail: obj }.
 * Never throws.
 */
export async function checkAiHealth() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) {
      return { available: false, reason: 'functions_not_running', detail: { status: res.status } };
    }
    const data = await res.json();
    if (data.anthropic_key !== 'present') {
      return { available: false, reason: 'no_api_key', detail: data };
    }
    return { available: true, reason: 'ok', detail: data };
  } catch (e) {
    // /api/health doesn't exist at all → we're running in plain Vite dev
    if (e.name === 'AbortError') {
      return { available: false, reason: 'timeout', detail: {} };
    }
    return { available: false, reason: 'no_functions_layer', detail: { error: e.message } };
  }
}

export function getAiMode() { return currentMode; }
export function setAiMode(mode) {
  currentMode = mode === 'real' ? 'real' : 'demo';
  try { localStorage.setItem('viled.ai.mode', currentMode); } catch {}
  return currentMode;
}

// Listeners so UI can re-render on mode change
const listeners = new Set();
export function onAiModeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function notify() { listeners.forEach(fn => { try { fn(currentMode); } catch {} }); }
const _setMode = setAiMode;
// eslint-disable-next-line no-func-assign
export const setAiModeWithNotify = (mode) => { _setMode(mode); notify(); return currentMode; };

const BRANDS_KNOWN = [
  'Cartier', 'Van Cleef & Arpels', 'Chopard', 'Audemars Piguet',
  'Bulgari', 'Graff', 'Tiffany', 'Harry Winston', 'Piaget',
  'Messika', 'Boucheron', 'Rolex', 'Patek Philippe',
];

const KEYWORD_TO_BRAND = {
  trinity: 'Cartier', panthère: 'Cartier', cartier: 'Cartier',
  alhambra: 'Van Cleef & Arpels', 'van cleef': 'Van Cleef & Arpels',
  happy: 'Chopard', mille: 'Chopard', chopard: 'Chopard',
  'royal oak': 'Audemars Piguet', 'audemars': 'Audemars Piguet',
  serpenti: 'Bulgari', bulgari: 'Bulgari', bvlgari: 'Bulgari',
  graff: 'Graff', aurora: 'Graff',
};

// ───────── Public API ─────────

export async function ingestRawItem(raw) {
  if (currentMode === 'real') {
    try {
      const result = await callApi('/api/ai/ingest', { raw: serializeRaw(raw) });
      return { ...result, _source: 'claude' };
    } catch (e) {
      console.warn('[AI] real ingest failed, falling back to demo:', e.message);
      const demo = demoIngest(raw);
      return { ...demo, _source: 'demo_fallback', _error: e.message };
    }
  }
  return { ...demoIngest(raw), _source: 'demo' };
}

export async function generateDraftsForChannel(master, channel, opts = {}) {
  if (currentMode === 'real') {
    try {
      const result = await callApi('/api/ai/draft', { master, channel, opts });
      return { ...result, _source: 'claude' };
    } catch (e) {
      console.warn(`[AI] real draft for ${channel} failed, falling back:`, e.message);
      return { ...demoDraft(master, channel, opts), _source: 'demo_fallback' };
    }
  }
  return { ...demoDraft(master, channel, opts), _source: 'demo' };
}

export function routeChannels(master) {
  // Routing is deterministic logic driven by master fields.
  // Same function on client and server.
  return computeRouting(master);
}

// ───────── Real-mode HTTP call ─────────

async function callApi(path, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout for Claude

  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.status === 503) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'API key not configured');
    }
    if (!res.ok) {
      const err = await res.text().catch(() => '');
      throw new Error(`API ${res.status}: ${err.slice(0, 140)}`);
    }
    return res.json();
  } catch (e) {
    clearTimeout(timeout);
    if (e.name === 'AbortError') throw new Error('Request timed out (>30s)');
    throw e;
  }
}

function serializeRaw(raw) {
  // Can't send File objects over JSON — server would get a pre-uploaded
  // storage reference. For demo we strip the binary.
  return {
    id: raw.id,
    kind: raw.kind,
    name: raw.name,
    mime: raw.mime,
    url: raw.url,
    text: raw.text,
  };
}

// ───────── DEMO mode — realistic ingestion ─────────

function demoIngest(raw) {
  const nameLower = (raw?.name || '').toLowerCase();
  const textLower = (raw?.text || '').toLowerCase();
  const blob = `${nameLower} ${textLower} ${raw?.url || ''}`.toLowerCase();

  // Brand detection
  const detectedBrand = detectBrand(blob);
  const brand = detectedBrand ? [detectedBrand] : ['Cartier']; // default fallback for demo

  // Info type
  const info_type = pickInfoType(blob);

  // Urgency — signals: "launch", "crisis", "embargo", "limited"
  let urgency = 3;
  if (/crisis|claim|complaint|scandal|breakage|broken/.test(blob)) urgency = 1;
  else if (/launch|debut|premiere|reveal|anniversary|unveil/.test(blob)) urgency = 2;
  else if (/backstage|archive|historical|reference/.test(blob)) urgency = 4;

  // Commercial / image importance
  const commercial_importance = info_type === 'product_launch' ? 5 :
    info_type === 'event' ? 4 : info_type === 'editorial_feature' ? 3 : 2;
  const image_importance = info_type === 'editorial_feature' ? 5 :
    info_type === 'event' ? 4 : 3;

  // Content layer
  const content_layer_primary =
    urgency === 1 ? 'Authority' :
    info_type === 'product_launch' ? 'Commerce' :
    info_type === 'editorial_feature' ? 'Editorial' :
    info_type === 'event' ? 'Brand' : 'Editorial';

  // Combined score
  const combined_score = Math.min(5,
    Math.round((6 - urgency) * 0.5 + commercial_importance * 0.3 + image_importance * 0.2)
  );

  // Title + summary — simulated
  const title = craftTitle(raw, brand[0], info_type);
  const summary = craftSummary(raw, brand[0], info_type, urgency);

  // Entities
  const entities = extractEntities(blob, brand[0]);

  // Embargo
  const embargoMatch = blob.match(/embargo[:\s]+([0-9]{1,2}\s*(?:april|may|apr|апр)[a-z]*\s*\d{0,4})/i);
  const embargo = embargoMatch ? embargoMatch[1] : (Math.random() < 0.2 ? '24 Apr 2026, 10:00 GMT' : null);

  // Duplicate check
  const duplicate_check = Math.random() < 0.22
    ? { status: 'near_dup', match: 'VH-20260118-0021 · similar product angle', score: 0.63 }
    : { status: 'clean' };

  // AI confidence — higher if source URL looks like a brand HQ
  const ai_confidence = detectedBrand
    ? Math.floor(82 + Math.random() * 14)
    : Math.floor(64 + Math.random() * 18);

  return {
    id: `VH-${todayId()}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
    title,
    summary,
    source_reliability: 85 + Math.floor(Math.random() * 10),
    information_type: info_type,
    brand,
    category: ['Jewelry'],
    market_city: ['Almaty', 'Astana'],
    urgency,
    commercial_importance,
    image_importance,
    combined_score,
    content_layer_primary,
    embargo,
    entities,
    duplicate_check,
    ai_confidence,
    requires_review: ai_confidence < 78 || urgency === 1,
    raw_ref: raw?.id,
  };
}

function detectBrand(blob) {
  for (const [kw, brand] of Object.entries(KEYWORD_TO_BRAND)) {
    if (blob.includes(kw)) return brand;
  }
  for (const b of BRANDS_KNOWN) {
    if (blob.includes(b.toLowerCase())) return b;
  }
  return null;
}

function pickInfoType(blob) {
  if (/launch|new collection|unveil|reveal|debut|premiere/.test(blob)) return 'product_launch';
  if (/event|gala|dinner|cocktail|ужин|party/.test(blob)) return 'event';
  if (/feature|interview|editorial|story/.test(blob)) return 'editorial_feature';
  if (/crisis|claim|complaint|issue/.test(blob)) return 'crisis';
  if (/sale|discount|offer|promo/.test(blob)) return 'commercial_offer';
  return 'editorial_feature';
}

function craftTitle(raw, brand, info_type) {
  const nameStem = raw?.name ? raw.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]/g, ' ').slice(0, 60) : '';
  if (info_type === 'product_launch') {
    return `${brand} — ${nameStem ? capitalize(nameStem) : 'new collection reveal'}`;
  }
  if (info_type === 'event') {
    return `${brand} — VIP event: ${nameStem || 'private dinner'}`;
  }
  if (info_type === 'crisis') {
    return `${brand} — customer claim requires escalation`;
  }
  if (info_type === 'editorial_feature') {
    return `${brand} — editorial feature (${nameStem || 'archive piece'})`;
  }
  return `${brand} — ${nameStem || 'new material'}`;
}

function craftSummary(raw, brand, info_type, urgency) {
  const base = {
    product_launch: `New ${brand} release. Commercial priority, likely to drive traffic across Viled Media and SMM. Stock placement and pricing to be confirmed by commerce.`,
    event: `${brand} VIP activation. Requires CRM outreach to top clients and social coverage. Photo/video crew assignment needed.`,
    crisis: `Customer claim concerning ${brand}. Requires immediate CEO + Head of CRM review. No external comms until investigation closes.`,
    editorial_feature: `${brand} editorial angle. Strong fit for long-form journal piece with archival cross-references.`,
    commercial_offer: `${brand} commercial offer. Time-bound. Best fit for WhatsApp VIP and targeted email.`,
  }[info_type] || `${brand} material. Routing to be reviewed.`;

  if (urgency === 1) return `🚨 ${base}`;
  return base;
}

function extractEntities(blob, brand) {
  const e = new Set();
  if (brand) e.add(brand);
  ['Almaty', 'Astana', 'Esentai', 'Dostyk', 'Paris', 'Geneva', 'Dubai'].forEach(c => {
    if (blob.includes(c.toLowerCase())) e.add(c);
  });
  const priceMatch = blob.match(/\$?\s?([0-9]{1,3}[,\s]?\d{3}(?:[,\s]?\d{3})?)/);
  if (priceMatch) e.add(`price: ${priceMatch[0].trim()}`);
  const dateMatch = blob.match(/\d{1,2}\s+(?:april|may|apr|jan|feb|mar|jun|jul|aug|sep|oct|nov|dec)/i);
  if (dateMatch) e.add(`date: ${dateMatch[0]}`);
  return Array.from(e);
}

// ───────── Channel routing logic ─────────

function computeRouting(master) {
  const { urgency, commercial_importance, image_importance, content_layer_primary, information_type } = master;
  const channels = [];

  // Viled Media Journal
  channels.push({
    channel: 'Viled Media Journal',
    include: image_importance >= 3 && (content_layer_primary === 'Editorial' || content_layer_primary === 'Authority' || content_layer_primary === 'Brand'),
    priority: urgency <= 2 ? 'high' : 'normal',
    reason: image_importance >= 3
      ? 'Strong editorial/image potential — fit for journal.'
      : 'Low image weight — not editorial-worthy.',
  });

  // Telegram
  channels.push({
    channel: 'Telegram',
    include: urgency <= 3 && information_type !== 'crisis',
    priority: urgency <= 2 ? 'high' : 'normal',
    reason: information_type === 'crisis'
      ? 'Crisis — no external channel until cleared.'
      : urgency <= 2 ? 'Timely announcement — fits TG pace.' : 'Standard TG post.',
  });

  // Instagram
  channels.push({
    channel: 'Instagram',
    include: image_importance >= 3 && information_type !== 'crisis',
    priority: image_importance >= 4 ? 'high' : 'normal',
    reason: image_importance < 3
      ? 'Not enough visual strength for IG.'
      : information_type === 'crisis' ? 'Crisis — blocked.' : 'Visual story — IG post + stories.',
  });

  // WhatsApp
  channels.push({
    channel: 'WhatsApp',
    include: commercial_importance >= 4 && information_type !== 'crisis',
    priority: commercial_importance === 5 ? 'high' : 'normal',
    reason: commercial_importance >= 4
      ? 'High commercial weight — VIP push.'
      : 'Not commercial enough for VIP push.',
  });

  // Email
  channels.push({
    channel: 'Email',
    include: urgency >= 2 && information_type !== 'crisis',
    priority: 'normal',
    reason: information_type === 'crisis'
      ? 'Crisis — blocked.'
      : 'Fits weekly digest slot.',
  });

  return channels;
}

// ───────── DEMO mode — draft generation ─────────

function demoDraft(master, channel, { regen } = {}) {
  const brand = master.brand?.[0] || 'the brand';
  const title = master.title;
  const urgency = master.urgency;
  const embargo = master.embargo;

  const embargoLine = embargo ? `\n\n⏱ Embargo: ${embargo}` : '';
  const variantSuffix = regen ? ' ·' : '';

  switch (channel) {
    case 'Telegram':
      return {
        body:
`${emojiFor(master)} ${title}

${master.summary}

${seasonalLine(master)}${embargoLine}`,
        length_info: '~480 chars',
        hashtags: `#${brand.replace(/[^a-zA-Z]/g, '')} #ViledMedia #LuxuryKZ${variantSuffix}`,
        cta: 'Запись на приватный показ — в директ',
      };

    case 'Instagram':
      return {
        body:
`${title}.

${master.summary}

Сохранённая элегантность и точность, которой ждут коллекционеры${variantSuffix}.`,
        length_info: '~320 chars · 3 stories',
        hashtags: `#${brand.replace(/[^a-zA-Z]/g, '')} #HighJewelry #ViledMedia #Almaty`,
        cta: 'Swipe up — запись на показ',
      };

    case 'WhatsApp':
      return {
        body:
`Dear [Client first name],

Позвольте сообщить лично: ${title.toLowerCase()}.
${master.summary}

Приватный показ доступен по записи, Esentai Boutique.

— Viled VIP Desk${variantSuffix}`,
        length_info: '~360 chars · personal',
        cta: 'Reply для записи',
      };

    case 'Email':
      return {
        body:
`Subject: ${title}

Уважаемый клиент,

В этом письме — ${master.summary.toLowerCase()}

Подробный обзор, историческая справка и точки продаж — внутри.

С уважением,
Viled Media${variantSuffix}`,
        length_info: 'weekly digest · slot 2',
        cta: 'Читать обзор →',
      };

    case 'Viled Media Journal':
      return {
        body:
`${title}

Long-form angle (draft):

• Историческая справка бренда и коллекции
• Интервью с региональным представителем
• Кросс-референс с архивом (см. duplicate check)
• Фотосет: редакционная съёмка + студийные планы
• Коммерческая секция: точки, цены (по согласованию)${variantSuffix}`,
        length_info: 'long-form · 1200–1800 words',
      };

    default:
      return { body: `Draft for ${channel} not defined.`, length_info: '' };
  }
}

function emojiFor(m) {
  if (m.urgency === 1) return '🚨';
  if (m.information_type === 'product_launch') return '◆';
  if (m.information_type === 'event') return '✦';
  return '•';
}

function seasonalLine(m) {
  const lines = [
    'Коллекция, собранная с тем же вниманием, что и главные архивные серии.',
    'Тот редкий случай, когда дизайн и коммерческая логика работают вместе.',
    'Материал, который стоит увидеть лично — фото не передаёт игру света.',
  ];
  return lines[Math.abs(hash(m.id || '') ) % lines.length];
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return h;
}

function todayId() {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
