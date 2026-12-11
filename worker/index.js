/* THE DRIFT FEVER WORKER, step one of two: /live/health and nothing else.

   driftfever.com is static assets (site/, built by build-site.js). This
   script runs only for the paths wrangler.jsonc names in
   run_worker_first (/live/*), and for a request that matches no asset,
   which it answers 404 exactly as the site did before it existed.

   The off switch comes first. Rooms are open only when BOTH the
   constant below is true AND the dashboard variable ROOMS_OPEN is
   "true" (or "1"). wrangler.jsonc sets keep_vars, so a deploy never
   overwrites the dashboard's value, and it never defines ROOMS_OPEN
   itself: with no variable set, rooms are shut and the park is solo.

   Step two (the room, a Durable Object) is a separate commit, so this
   one can be pushed alone and still removed by a revert. */

const ROOMS = true;   // the one line: false shuts every room, whatever the dashboard says

function roomsOpen(env) {
  if (!ROOMS) return false;
  const v = String((env && env.ROOMS_OPEN) || '').trim().toLowerCase();
  return v === 'true' || v === '1';
}

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/live/health') return json({ ok: true, open: roomsOpen(env) });
    return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
  },
};

/* Nothing else may be exported from this module: the Workers runtime
   takes every named export as a handler or a class and refuses to start
   on anything else (measured: an exported constant here failed wrangler
   dev, while `wrangler deploy --dry-run` passed it). */
