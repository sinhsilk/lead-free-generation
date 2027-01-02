// Serves bundled-language article pages verbatim from chunked JSON
// static assets (/bundles/{lang}/{chunk}.json), keeping the original
// URL, canonical, hreflang and JSON-LD byte-identical to the static
// page it replaces. Exists because Cloudflare Pages Free caps a
// deployment at 20,000 files (bundle-articles-20261231).
// 256 chunks/lang keeps each JSON.parse ~0.4 MB, inside the Free
// 10 ms CPU budget (checker 31/12/2026 MAJOR-1).
const CHUNKS = 256;
let headersCache = null;
const chunkCache = new Map();

function chunkOf(slug) {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) {
    h ^= slug.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % CHUNKS;
}

export async function serveBundledArticle(context, lang) {
  const slug = context.params.slug;
  if (!slug || slug.includes("/") || slug.includes("..")) {
    return context.next();
  }
  const url = new URL(context.request.url);
  const key = `${lang}/${chunkOf(slug)}`;
  let map = chunkCache.get(key);
  if (!map) {
    const res = await context.env.ASSETS.fetch(
      new URL(`/bundles/${key}.json`, url));
    if (!res.ok) {
      console.error("bundle chunk missing", key, res.status);
      return context.next();
    }
    try { map = await res.json(); } catch (e) {
      console.error("bundle chunk parse failed", key, String(e));
      return context.next();
    }
    if (chunkCache.size >= 64) chunkCache.delete(chunkCache.keys().next().value);
    chunkCache.set(key, map);
  }
  const html = map[slug];
  if (typeof html !== "string") return context.next();
  // Canonical form ends with "/"; the static page redirected the
  // slashless form, so do the same instead of serving a duplicate 200.
  if (!url.pathname.endsWith("/")) {
    url.pathname += "/";
    return Response.redirect(url.toString(), 301);
  }
  if (!headersCache) {
    try {
      const hr = await context.env.ASSETS.fetch(
        new URL("/bundles/_headers.json", url));
      if (hr.ok) headersCache = await hr.json();
    } catch (e) { console.error("bundle headers fetch failed", String(e)); }
  }
  const headers = new Headers(headersCache || {});
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("content-length",
    String(new TextEncoder().encode(html).length));
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "public, max-age=0, must-revalidate");
  }
  return new Response(
    context.request.method === "HEAD" ? null : html,
    { status: 200, headers });
}
