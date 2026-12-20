// Canonical domain is leadfreegeneration.org (user decision 13 Dec 2026).
// 301-redirect the .com domain to .org, preserving path and query.
// The _redirects domain rule alone did not take effect for .com live,
// so this middleware enforces it at the edge for every request.

// alias-i18n-2026-12-20: guessed-path aliases existed only in English
// (_redirects), so /vi/login/, /ar/dashboard/ etc. returned 404 while
// /login/ redirected. Mirror every English alias under the 11 language
// prefixes here instead of adding 37 _redirects rules past its ceiling.
// Explicit language list: real pages such as /about/team/ never match.
// Also covers trailing-slash feed/manifest aliases (/vi/feed/ was 404).
const ALIAS_LANGS = ["vi","zh","ar","ur","fr","es","pt","ru","hi","bn","id"];
const ALIAS_MAP = {
  "about-us": "about/", "contact-us": "contact/",
  "privacy-policy": "privacy/", "terms-of-service": "terms/",
  "team": "about/team/", "join": "get-involved/",
  "volunteer": "get-involved/volunteer/", "donate-now": "donate/",
  "login": "academy/dashboard/", "sign-in": "academy/dashboard/",
  "register": "academy/dashboard/", "account": "academy/dashboard/",
  "dashboard": "academy/dashboard/", "courses": "academy/catalog/",
  "feed": "feed.xml", "rss": "feed.xml", "rss.xml": "feed.xml",
  "index.xml": "feed.xml", "manifest.json": "site.webmanifest",
  "manifest.webmanifest": "site.webmanifest",
};
const ALIAS_SPLAT = ["news", "blog", "articles"];
function aliasRedirect(url) {
  const seg = url.pathname.split("/").filter(Boolean);
  let lang = "", rest = seg;
  if (seg.length && ALIAS_LANGS.includes(seg[0])) { lang = seg[0]; rest = seg.slice(1); }
  if (!rest.length) return null;
  const prefix = lang ? "/" + lang + "/" : "/";
  if (ALIAS_SPLAT.includes(rest[0])) {
    if (!lang) return null; // English splat already in _redirects
    return prefix + "updates/" + rest.slice(1).join("/") +
      (rest.length > 1 && url.pathname.endsWith("/") ? "/" : "");
  }
  if (rest.length === 1 && ALIAS_MAP[rest[0]]) {
    // English bare forms already redirect via _redirects; the slash
    // forms of feed/manifest aliases do not, so handle those here.
    if (!lang && !url.pathname.endsWith("/")) return null;
    if (!lang && !["feed","rss","rss.xml","index.xml","manifest.json",
        "manifest.webmanifest"].includes(rest[0])) return null;
    return prefix + ALIAS_MAP[rest[0]];
  }
  return null;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "leadfreegeneration.com" || url.hostname === "www.leadfreegeneration.com") {
    url.hostname = "leadfreegeneration.org";
    url.protocol = "https:";
    return Response.redirect(url.toString(), 301);
  }
  // double-slash-2026-12-20: repeated-slash paths (//vi/, /vi//academy/,
  // //sitemap.xml) answered 200 with duplicate content live instead of
  // redirecting to the canonical single-slash URL. Collapse every run
  // of slashes in the pathname, preserving query; 301 for GET/HEAD,
  // 308 otherwise so the method/body survive. Encoded %2f stays a 404
  // (pathname keeps %2f, never decoded into a separator here).
  // lowercase-path-2026-12-20: every canonical URL on the site is
  // lowercase (sitemap 4,625 loc, 0 uppercase; certificate codes ride
  // in query/form fields, never the path), yet /ACADEMY/, /VI/,
  // /FEED.XML all answered 404. Canonicalise case together with the
  // double-slash collapse above in ONE redirect, preserving query;
  // 301 for GET/HEAD, 308 otherwise. Percent-encoded paths are left
  // alone (%2f must stay a 404, never decoded), and the sensitive
  // root files of rule 102 keep their exact 301/404 answers.
  const SENSITIVE = ["/readme.md", "/.gitignore", "/.git/config",
    "/package.json", "/.env", "/agents.md", "/memory.md"];
  const collapsed = url.pathname.replace(/\/{2,}/g, "/");
  const lowered = collapsed.includes("%") ||
      SENSITIVE.includes(collapsed.toLowerCase())
    ? collapsed : collapsed.toLowerCase();
  if (lowered !== url.pathname) {
    url.pathname = lowered;
    const m = context.request.method;
    return Response.redirect(url.toString(),
      (m === "GET" || m === "HEAD") ? 301 : 308);
  }
  const alias = aliasRedirect(url);
  if (alias) {
    url.pathname = alias;
    return Response.redirect(url.toString(), 301);
  }
  const res = await context.next();
  // allow-405-2026-12-20: every 405 live lacked the Allow header
  // RFC 9110 requires (13 API endpoints + static pages, OPTIONS/PUT).
  // Method map mirrors the onRequestGet/onRequestPost exports in
  // functions/api/**; HEAD is not routed to GET handlers (404 live),
  // so API Allow lists GET/POST only. Unknown /api/* paths answered
  // 405 to non-GET methods but 404 to GET: normalise to 404 JSON.
  if (res.status === 405 && !res.headers.has("allow")) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const API_ALLOW = {
      "/api/account": "POST", "/api/contact": "POST",
      "/api/academy/events": "POST", "/api/exam/start": "POST",
      "/api/exam/submit": "POST",
      "/api/verify": "GET", "/api/academy/badge": "GET",
      "/api/academy/apply": "GET, POST",
      "/api/academy/cohort": "GET, POST",
      "/api/academy/portfolio": "GET, POST",
      "/api/academy/portfolio-review": "GET, POST",
      "/api/academy/referral": "GET, POST",
      "/api/network/affiliate": "GET, POST",
    };
    if (path.startsWith("/api/") && !(path in API_ALLOW)) {
      return new Response(
        JSON.stringify({ ok: false, error: "not_found" }),
        { status: 404,
          headers: { "content-type": "application/json; charset=utf-8",
                     "cache-control": "no-store",
                     "x-robots-tag": "noindex" } });
    }
    const headers = new Headers(res.headers);
    headers.set("allow", API_ALLOW[path] || "GET, HEAD");
    return new Response(res.body, { status: res.status,
      statusText: res.statusText, headers });
  }
  return res;
}
