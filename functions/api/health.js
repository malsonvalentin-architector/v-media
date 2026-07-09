/**
 * GET /api/health
 *
 * Lightweight diagnostic endpoint. Tells the UI whether:
 *   - the Cloudflare Functions layer is running at all
 *   - the ANTHROPIC_API_KEY binding is present (without exposing the key)
 *
 * The UI uses this to show a green/red dot and a tooltip explaining
 * exactly what's wrong if something doesn't work.
 */
export async function onRequest({ env }) {
  const hasKey = !!env.ANTHROPIC_API_KEY;
  const keyLen = hasKey ? env.ANTHROPIC_API_KEY.length : 0;

  return new Response(JSON.stringify({
    ok: true,
    functions: 'running',
    anthropic_key: hasKey ? 'present' : 'missing',
    key_length: keyLen,
    timestamp: new Date().toISOString(),
  }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}
