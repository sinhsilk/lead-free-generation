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
  const alias = aliasRedirect(url);
  if (alias) {
    url.pathname = alias;
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
