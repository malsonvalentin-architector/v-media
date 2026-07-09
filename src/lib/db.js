/**
 * Supabase client (optional).
 *
 * This file is safe to import even when Supabase is not configured — it
 * returns a no-op stub that lets the UI keep working in demo mode.
 *
 * To activate:
 *   1) npm i @supabase/supabase-js
 *   2) Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env (or CF Pages env).
 *   3) Run the SQL in supabase/migrations/0001_init.sql on your project.
 */

let client = null;

export function getDb() {
  if (client) return client;

  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !key) {
    client = makeStub();
    return client;
  }

  try {
    // Lazy import — only if the package is installed.
    const mod = import('@supabase/supabase-js');
    client = {
      ready: mod.then(m => m.createClient(url, key)),
      get: async () => (await client.ready),
    };
    return client;
  } catch {
    client = makeStub();
    return client;
  }
}

function makeStub() {
  return {
    ready: Promise.resolve(null),
    get: async () => null,
    isStub: true,
  };
}

/**
 * High-level hub operations. Each returns gracefully if the DB stub is
 * active, so the UI can stay functional while you're still wiring things up.
 */
export const hubDb = {
  async saveRaw(item) {
    const db = await getDb().get();
    if (!db) return { ok: false, stub: true };
    const { error } = await db.from('raw_intake').insert({
      id: item.id, kind: item.kind, name: item.name,
      mime: item.mime, size_bytes: item.size, url: item.url,
      text_body: item.text, status: item.status || 'raw',
    });
    return { ok: !error, error };
  },

  async saveMaster(master) {
    const db = await getDb().get();
    if (!db) return { ok: false, stub: true };
    const { error } = await db.from('masters').upsert(master);
    return { ok: !error, error };
  },

  async saveDraft(masterId, channel, draft) {
    const db = await getDb().get();
    if (!db) return { ok: false, stub: true };
    const { error } = await db.from('drafts').insert({
      master_id: masterId, channel,
      body: draft.body, length_info: draft.length_info,
      hashtags: draft.hashtags, cta: draft.cta,
    });
    return { ok: !error, error };
  },

  async logAction(masterId, actor, action, detail) {
    const db = await getDb().get();
    if (!db) return { ok: false, stub: true };
    const { error } = await db.from('audit_log').insert({
      master_id: masterId, actor, action, detail,
    });
    return { ok: !error, error };
  },
};
