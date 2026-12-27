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
  "atom": "atom.xml",
  "index.xml": "feed.xml", "manifest.json": "site.webmanifest",
  "search-index": "search/", // machine-ext-suffix-2026-12-21
  "manifest.webmanifest": "site.webmanifest",
};
const ALIAS_SPLAT = ["news", "blog", "articles"];
// lang-machine-2026-12-20: root-only machine files guessed under a
// language prefix (/vi/robots.txt, /ar/robots.txt, /zh/llms.txt,
// /vi/humans.txt, /vi/security.txt, /vi/.well-known/security.txt,
// /vi/sw.js, /vi/favicon.ico) all answered a localised 404 live,
// while per-language machine files that really exist (feed.xml,
// atom.xml, feed.json, opensearch.xml, site.webmanifest) load fine
// and are never touched here. Redirect the whole root-only family
// (11 languages x every root machine file + bare alias forms that
// _redirects already serves in English) onto its canonical root
// URL in the same single redirect as slash/case/locale/html
// canonicalisation. No sitemap URL is a language prefix plus one
// of these names, so no real page can match.
const MACHINE_ROOT = {
  "robots.txt": "/robots.txt", "robots": "/robots.txt",
  "humans.txt": "/humans.txt", "humans": "/humans.txt",
  "llms.txt": "/llms.txt", "llms": "/llms.txt",
  "ads.txt": "/ads.txt", "ads": "/ads.txt",
  "app-ads.txt": "/app-ads.txt", "app-ads": "/app-ads.txt",
  "browserconfig.xml": "/browserconfig.xml",
  "browserconfig": "/browserconfig.xml",
  "speculation-rules.json": "/speculation-rules.json",
  "speculation-rules": "/speculation-rules.json",
  "sw.js": "/sw.js", "sw": "/sw.js",
  "service-worker.js": "/sw.js", "service-worker": "/sw.js",
  "favicon.ico": "/favicon.ico", "favicon": "/favicon.ico",
  "sitemap.xml": "/sitemap.xml",
  "security.txt": "/.well-known/security.txt",
  "security": "/.well-known/security.txt",
  "gpc.json": "/.well-known/gpc.json", "gpc": "/.well-known/gpc.json",
  // tdmrep-wellknown-2026-12-22: TDMRep declaration aliases,
  // same family as gpc/security above.
  "tdmrep.json": "/.well-known/tdmrep.json",
  "tdmrep": "/.well-known/tdmrep.json",
  // api-catalog-wellknown-2026-12-22: RFC 9727 catalogue
  // aliases, same family as gpc/tdmrep above.
  "api-catalog.json": "/.well-known/api-catalog",
  "api-catalog": "/.well-known/api-catalog",
  // openapi-service-desc-2026-12-22: OpenAPI description
  // aliases, same family as tdmrep/api-catalog above.
  "openapi.json": "/openapi.json",
  "openapi": "/openapi.json",
};
function aliasRedirect(url) {
  const seg = url.pathname.split("/").filter(Boolean);
  let lang = "", rest = seg;
  if (seg.length && ALIAS_LANGS.includes(seg[0])) { lang = seg[0]; rest = seg.slice(1); }
  if (!rest.length) return null;
  if (rest.length === 1 && MACHINE_ROOT[rest[0]] &&
      (lang || url.pathname.endsWith("/")))
    return MACHINE_ROOT[rest[0]];
  if (lang && rest.length === 2 && rest[0] === ".well-known" &&
      (rest[1] === "security.txt" || rest[1] === "gpc.json" ||
       rest[1] === "tdmrep.json" || rest[1] === "api-catalog"))
    return "/.well-known/" + rest[1];
  const prefix = lang ? "/" + lang + "/" : "/";
  // home-alias-2026-12-21: guessed home-page spellings (/home/,
  // /homepage/, /main/, /default/, /start/, /landing/, /frontpage/,
  // /front-page/, /home-page/, /welcome/, /index/ and the localised
  // /vi/trang-chu/, /es/inicio/, /fr/accueil/, /id/beranda/) all
  // answered 404 live in every language, and /HOME/ + /home.html +
  // /vi-vn/home/ redirected one step only to the still-404 alias.
  // No sitemap URL is one of these names (4,625 loc, 0), so send
  // the whole family to its language home in the same single
  // redirect as slash/case/locale/html canonicalisation.
  const homeRest = !lang && rest[0] === "en" ? rest.slice(1) : rest;
  if (homeRest.length === 1 && ["home", "homepage", "home-page", "main",
      "default", "start", "landing", "frontpage", "front-page",
      "welcome", "index", "trang-chu", "inicio", "accueil",
      "beranda"].includes(homeRest[0]))
    return prefix;
  if (ALIAS_SPLAT.includes(rest[0])) {
    if (!lang) return null; // English splat already in _redirects
    return prefix + "updates/" + rest.slice(1).join("/") +
      (rest.length > 1 && url.pathname.endsWith("/") ? "/" : "");
  }
  if (rest.length === 1 && ALIAS_MAP[rest[0]]) {
    // English bare forms already redirect via _redirects; the slash
    // forms of feed/manifest aliases do not, so handle those here.
    if (!lang && !url.pathname.endsWith("/")) return null;
    if (!lang && !["feed","rss","rss.xml","index.xml","atom","manifest.json","search-index",
        "manifest.webmanifest"].includes(rest[0])) return null;
    return prefix + ALIAS_MAP[rest[0]];
  }
  return null;
}

// redirect-headers-2026-12-20: redirects built by this middleware
// (.com -> .org, slash/case/percent canonicalisation, language
// aliases) went out with NO security headers live, while static and
// _redirects responses carry HSTS/nosniff/referrer-policy from
// _headers (Response.redirect headers are immutable and _headers
// does not apply to function responses). Build every middleware
// redirect through this helper with the same header values _headers
// uses; the unknown-API JSON 404 gets them too.
// locale-alias-2026-12-20: region/script locale prefixes guessed
// from browsers and shared links (/vi-vn/, /en-us/, /zh-cn/,
// /pt-br/ and the other 8 site languages) all answered 404 live,
// while bare /en/ already redirects home. Map <lang>-<region> (and
// zh-hans/zh-hant, underscore spellings) onto the site's bare
// language prefix, English onto the root, preserving the rest of
// the path and query. No sitemap URL starts with a <lang>-<xx>/
// segment (checked 4,625 loc), so no real page can match.
function localeRedirect(pathname) {
  const m = pathname.match(/^\/(en|vi|zh|ar|ur|fr|es|pt|ru|hi|bn|id)[-_](?:[a-z]{2}|hans|hant)(\/.*)?$/);
  if (!m) return null;
  const rest = m[2] || "/";
  return m[1] === "en" ? rest : "/" + m[1] + rest;
}

// dup-lang-2026-12-21: duplicated or mismatched language prefixes
// (/vi/vi/about/, /vi/vi/, /ar/ar/academy/catalog/, /vi/en/about/,
// /vi/fr/about/, /vi/vi/vi/about/) all answered 404 live, and
// /en/en/about/ + /vi-vn/vi/about/ + /VI/VI/ABOUT/ redirected one
// step only to the still-404 doubled spelling. No sitemap URL
// starts with two language segments (4,625 loc, 0), so collapse a
// leading run of language codes onto one prefix in the same single
// redirect as slash/case/locale/html/alias canonicalisation: the
// first non-English code wins (English is the root), directory
// pages gain their slash, index -> its directory, 404/offline and
// real files stay bare. api/ and press/ paths are never touched
// (/vi/press/ is a real page).
const DUP_LANGS = ["en", ...ALIAS_LANGS];
function dupLangRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  const asLang = (s) => {
    if (DUP_LANGS.includes(s)) return s;
    const m = s.match(/^(en|vi|zh|ar|ur|fr|es|pt|ru|hi|bn|id)[-_](?:[a-z]{2}|hans|hant)$/);
    return m ? m[1] : null;
  };
  let run = 0;
  while (run < seg.length && asLang(seg[run])) run++;
  if (run < 2) return null;
  const rest = seg.slice(run);
  if (rest.includes("press") || rest[0] === "api") return null;
  const lang = seg.slice(0, run).map(asLang).find((s) => s !== "en") || "";
  const prefix = lang ? "/" + lang : "";
  if (!rest.length) return prefix + "/";
  let out = prefix + "/" + rest.join("/");
  const last = rest[rest.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}

// html-suffix-2026-12-20: .html/.htm spellings of directory pages
// (/about.html, /vi/about.html, /academy/catalog.html, /about.htm)
// all answered 404 live, while /index.html and /404.html already
// redirect via Pages. No sitemap URL ends .html (4,625 loc, 0), so
// strip the suffix onto the canonical directory URL in the same
// single redirect as slash/case/locale/alias canonicalisation:
// index -> its directory, 404/offline -> bare (Pages serves them
// slashless), anything else -> directory slash. api/ and press/
// paths are never touched.
// legacy-ext-2026-12-20: legacy server-extension spellings of
// canonical paths (/about.php, /vi/about.php, /about.asp, .aspx,
// .jsp, .shtml, .cfm, .cgi, .pl, /index.php, /login.aspx,
// /feed.php, /sitemap.php, /robots.php, /about.php/) all answered
// 404 live, and /ABOUT.PHP / /vi-vn/about.php redirected one step
// only to the still-404 legacy spelling. No sitemap URL ends in a
// legacy extension (4,625 loc, 0), so strip the suffix onto the
// canonical URL in the same single redirect as slash/case/locale/
// html/alias canonicalisation: directory pages gain their slash,
// index/default -> its directory, 404/offline stay bare, feed/rss/
// atom bases land on their real .xml file (language prefix kept),
// root-only machine bases (sitemap/robots/humans/llms/security...)
// land on the canonical root file, wp-login joins the login alias.
// api/ and press/ paths are never touched.
function htmlRedirect(pathname) {
  if (pathname.startsWith("/api/")) return null;
  // machine-ext-suffix-2026-12-21: machine-extension spellings of
  // directory pages (/about.json, /about.xml, /about.txt, /about.md,
  // /about.rss, /about.yaml, /vi/about.json, /academy/catalog.json,
  // /login.json, /home.json, /index.json) all answered 404 live, and
  // canonicalisation only moved one step to that 404 (/ABOUT.JSON,
  // /vi-vn/about.json, /about.json/). No sitemap URL ends in one of
  // these extensions (4,625 loc, 0), so strip the suffix onto the
  // canonical URL in the same single redirect. Real machine files
  // are never touched: feed.json/feed.xml/atom.xml/opensearch.xml/
  // sitemap.xml/robots.txt/humans.txt/llms.txt/ads.txt/app-ads.txt/
  // security.txt/browserconfig.xml/speculation-rules.json/gpc.json
  // at root, language prefix or .well-known, manifest.json/rss.xml/
  // index.xml (alias family), dotted stems (search-index.vi.json),
  // and anything under assets/. A feed/rss/atom stem below a page
  // (/about/feed.json, /about/rss.xml) lands on that page; at root
  // or language level it lands on its real .xml file.
  // backup-ext-2026-12-21: backup/temp-editor spellings of canonical
  // paths (/about.bak, /vi/about.old, /academy/catalog.orig, .save,
  // .tmp, .swp, .bkp, .backup, .dist, .sample, .example, .disabled,
  // /about~, /about.html.bak, /feed.xml.bak, /sitemap.xml.old,
  // /robots.txt.bak, /index.bak, /login.bak) all answered 404 live,
  // and /ABOUT.BAK + /vi-vn/about.bak redirected one step only to
  // the still-404 backup spelling. No sitemap URL ends in one of
  // these suffixes (4,625 loc, 0), so strip the suffix onto the
  // canonical URL in the same single redirect as slash/case/locale/
  // dup-lang/underscore/hyphen/html/alias canonicalisation: a dotted
  // base recurses (about.html.bak -> /about/) or lands on the real
  // file itself (feed.xml.bak -> /feed.xml), directory pages gain
  // their slash, index/default -> directory, feed/rss/atom -> .xml,
  // sitemap stems -> /sitemap.xml, root machine bases and wp-login
  // keep their existing targets. Sensitive root bases keep their
  // exact rule-102 answers (README.md.bak and .gitignore.bak -> /,
  // .env.bak -> /.env, package.json.bak -> /package.json).
  // api/ and press/ paths are never touched.
  // script-ext-2026-12-21: remaining script/template-engine
  // spellings of canonical paths (.py, .rb, .do, .action, .jspx,
  // .xhtml, .erb, .ejs, .hbs, .twig, .liquid, .cshtml, .vbhtml,
  // .njk, .mustache, .handlebars, .groovy, .lua; /vi/about.py,
  // /index.py, /login.py, /feed.py, /sitemap.py, /robots.py,
  // /about.py/) all answered 404 live, and /ABOUT.PY +
  // /vi-vn/about.py redirected one step only to the still-404
  // script spelling. No sitemap URL ends in one of these
  // extensions (4,625 loc, 0), so strip the suffix onto the
  // canonical URL in the same single redirect as slash/case/
  // locale/dup-lang/underscore/hyphen/html/alias canonicalisation,
  // exactly like the legacy-ext family above: directory pages
  // gain their slash, index/default -> directory, feed/rss/atom
  // -> .xml, sitemap stems -> /sitemap.xml, root machine bases
  // and wp-login keep their existing targets. Binary/archive/
  // data extensions (.exe, .zip, .csv...) are deliberately NOT
  // in this family: they can name real downloads. api/ and
  // press/ paths are never touched.
  const m = pathname.match(
    /^(.*)\.(html|htm|php|asp|aspx|jsp|shtml|cfm|cgi|pl|json|xml|txt|md|rss|yaml|yml|gz|bz2|bak|old|orig|save|tmp|swp|bkp|backup|dist|sample|example|disabled|py|rb|do|action|jspx|xhtml|erb|ejs|hbs|twig|liquid|cshtml|vbhtml|njk|mustache|handlebars|groovy|lua)$/)
    || pathname.match(/^(.*[^/])~$/);
  if (!m) return null;
  const base = m[1], ext = m[2] || "bak";
  const seg = base.split("/").filter(Boolean);
  if (!seg.length || seg.includes("press")) return null;
  const last = seg[seg.length - 1];
  const machineExt = ["json","xml","txt","md","rss","yaml","yml","gz","bz2"].includes(ext);
  const backupExt = ["bak","old","orig","save","tmp","swp","bkp",
    "backup","dist","sample","example","disabled"].includes(ext);
  if (backupExt && last.includes(".")) {
    const sensitiveBase = { "readme.md": "/", ".gitignore": "/",
      ".env": "/.env", "package.json": "/package.json",
      "agents.md": "/AGENTS.md", "memory.md": "/MEMORY.md" };
    if (seg.length === 1 && sensitiveBase[last.toLowerCase()])
      return sensitiveBase[last.toLowerCase()];
    return htmlRedirect(base) || base;
  }
  if (machineExt) {
    // sitemap-variants-2026-12-21: sub-sitemap spellings from other
    // CMSs (/post-sitemap.xml, /page-sitemap.xml, /wp-sitemap.xml,
    // /news-sitemap.xml, /sitemap1.xml, /vi/post-sitemap.xml,
    // /sitemaps.xml) redirected one step to a 404 directory, and
    // compressed forms (/sitemap.xml.gz, /sitemap.gz,
    // /post-sitemap.xml.gz) answered 404. This site serves ONE
    // sitemap and no sitemap.xml loc contains "sitemap" (4,625
    // loc, 0), so any last segment containing "sitemap" with a
    // machine/legacy extension lands on /sitemap.xml in the same
    // single redirect. The exact root /sitemap.xml and the HTML
    // /sitemap/ page (no extension) are never touched; press/ and
    // api/ are excluded above.
    if (last.replace(/_/g, "-").includes("sitemap") &&
        !(seg.length === 1 && last === "sitemap" && ext === "xml") &&
        // 27/12/2026: real sitemap parts sitemap-1.xml.. (index at
        // /sitemap.xml after the one-file sitemap passed the
        // Cloudflare Pages 25 MiB file limit) must serve, not fold.
        !(seg.length === 1 && /^sitemap-\d+$/.test(last) && ext === "xml"))
      return "/sitemap.xml";
    if (last.includes(".") || seg[0] === "assets") return null;
    if (seg.length === 1 &&
        ["readme","agents","memory","package"].includes(last.toLowerCase()))
      return null; // rule-102 sensitive root files keep exact answers
    const rootish = seg.length === 1 ||
      (seg.length === 2 && ALIAS_LANGS.includes(seg[0])) ||
      (seg.length === 2 && seg[0] === ".well-known");
    const realFile = { "feed.json": 1, "feed.xml": 1, "atom.xml": 1,
      "opensearch.xml": 1, "sitemap.xml": 1, "robots.txt": 1,
      "humans.txt": 1, "llms.txt": 1, "ads.txt": 1, "app-ads.txt": 1,
      "security.txt": 1, "browserconfig.xml": 1,
      "speculation-rules.json": 1, "gpc.json": 1, "tdmrep.json": 1, "openapi.json": 1,
      "manifest.json": 1,
      "rss.xml": 1, "index.xml": 1 };
    if (rootish && realFile[last + "." + ext]) return null;
    if (seg.length === 1 && /^sitemap-\d+$/.test(last) && ext === "xml")
      return null; // real sitemap part, 27/12/2026 split
    if (last.replace(/_/g, "-") === "sitemap-index") return "/sitemap.xml";
    if ((last === "feed" || last === "rss" || last === "atom") && !rootish)
      return "/" + seg.slice(0, -1).join("/") + "/";
  }
  if (last === "index" || last === "default")
    return base.slice(0, -last.length) || "/";
  if (last === "404" || last === "offline") return base;
  if (last === "feed" || last === "rss") return base + ".xml";
  if (last === "atom") return base + ".xml";
  if (last.replace(/_/g, "-").includes("sitemap") &&
      !(seg.length === 1 && /^sitemap-\d+$/.test(last) && ext === "xml"))
    return "/sitemap.xml"; // sitemap-variants-2026-12-21
  if (MACHINE_ROOT[last]) return MACHINE_ROOT[last];
  if (last === "wp-login") return "/academy/dashboard/";
  if (last === "wp-signup" || last === "wp-activate")
    return "/academy/dashboard/"; // wp-legacy-2026-12-21
  if (last === "xmlrpc" || last === "wp-cron") return "/";
  return base + "/";
}
// file-slash-2026-12-20: trailing-slash spellings of real files
// (/sitemap.xml/, /vi/feed.xml/, /robots.txt/, /assets/favicon.svg/)
// all answered 404 live -- 72 machine files x 12 languages plus root
// files inventoried 404, while the slashless forms are canonical.
// No sitemap URL has a dot in its last segment (4,625 loc), so strip
// the slash after a known file extension onto the canonical file URL
// in the same single redirect as slash/case/locale/html/alias
// canonicalisation (/about.html/ -> /about/, /vi-vn/feed.xml/ ->
// /vi/feed.xml/). api/ and press/ paths are never touched.
function fileSlashRedirect(pathname) {
  if (pathname.startsWith("/api/")) return null;
  const m = pathname.match(
    /^(.*(?:\.(?:html?|php|asp|aspx|jsp|shtml|cfm|cgi|pl|xml|json|geojson|txt|js|css|svg|png|jpe?g|gif|webp|avif|ico|pdf|csv|md|webmanifest|woff2?|zip|gz|bz2|bak|old|orig|save|tmp|swp|bkp|backup|dist|sample|example|disabled|py|rb|do|action|jspx|xhtml|erb|ejs|hbs|twig|liquid|cshtml|vbhtml|njk|mustache|handlebars|groovy|lua)|~))\/+$/);
  if (!m) return null;
  if (m[1].split("/").filter(Boolean).includes("press")) return null;
  return m[1];
}
// dot-suffix-2026-12-20: trailing-dot spellings of canonical paths
// (/about./, /about., /vi./about/, /sitemap.xml., /vi/feed.xml.,
// /login.html.) all answered 404 live, and /README.md. redirected
// only to the lowercase dotted spelling (404 there). No sitemap URL
// has a segment ending in a dot (4,625 loc, 0), so strip trailing
// dots from every segment onto the canonical URL in the same single
// redirect as slash/case/locale/html/alias canonicalisation:
// directory pages gain their slash, files keep none, index -> its
// directory, 404/offline stay bare. Sensitive root variants are
// handled by the SENSITIVE check below, which now ignores trailing
// dots/slashes. api/ and press/ paths are never touched. The same
// inventory found the atom feed alias missing (feed/rss existed,
// /atom/ and /vi/atom/ 404) and English bare root-machine slash
// forms (/robots/, /humans/, /llms/, /security/ ...) 404 while the
// slashless and language-prefixed forms already redirected; both
// gaps close above so dotted spellings land in ONE redirect.
function dotSuffixRedirect(pathname) {
  if (pathname.startsWith("/api/")) return null;
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (!seg.some((s) => /[^.]\.+$/.test(s))) return null;
  const stripped = seg.map((s) => s.replace(/\.+$/, ""));
  if (stripped.some((s) => !s) || stripped.includes("press") ||
      stripped[0] === "api") return null;
  let out = "/" + stripped.join("/");
  const last = stripped[stripped.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// unicode-junk-2026-12-21: copy-paste Unicode junk on path
// segments -- invisible/format characters (ZWSP U+200B, ZWNJ
// U+200C, ZWJ U+200D, BOM U+FEFF, soft hyphen U+00AD, word
// joiner U+2060, Mongolian vowel separator U+180E, bidi marks/
// controls U+200E/200F/202A-202E/2066-2069), space-like
// characters (NBSP U+00A0, narrow NBSP U+202F, figure space
// U+2007, U+2000-200A, ideographic space U+3000), combining
// marks (U+0300-036F) and fullwidth ASCII (U+FF01-FF5E:
// /\uFF41bout/, /get\uFF0Dinvolved/, /feed\uFF0Exml,
// /about\uFF0F) -- all answered 404 live (POST 405), and
// spellings carrying another trigger moved one step only to the
// still-404 junk spelling (/feed%20ZWSP.xml -> /feedZWSP/,
// /vi-vn/aboutZWSP/ -> /vi/aboutZWSP/, /READMEZWSP.md ->
// /READMEZWSP/). No sitemap URL contains non-ASCII or %
// (4,625 loc, 0/0), so: invisible/format and combining marks
// are stripped, space-like runs become one hyphen (edge runs
// stripped, all-junk segments dropped), fullwidth ASCII maps
// to plain ASCII (fullwidth slash becomes a separator, the
// rest then flows through junk/punct/underscore handling).
// Combined into the same single redirect as slash/case/locale/
// dup-lang/underscore/hyphen/html/alias/query canonicalisation;
// sensitive root variants keep their rule-102 answers via the
// unicode-stripped sensitive key below. api/ and press/ paths
// and segments starting with "_" are never touched, including
// spellings that would clean into them.
function unicodeRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (seg.includes("press") || seg[0] === "api" ||
      seg.some((x) => x.startsWith("_"))) return null;
  // default-ignorable-2026-12-21: the remaining default-
  // ignorable/format characters the unicode-junk family above
  // did not yet strip -- variation selectors (U+FE00-FE0F,
  // U+E0100-E01EF), tag characters (U+E0001, U+E0020-E007F),
  // interlinear annotation/specials (U+FFF0-FFFD), Arabic
  // letter mark U+061C, Hangul fillers (U+115F/1160/3164/
  // FFA0), Khmer inherent aq/aa (U+17B4/17B5), Mongolian free
  // variation selectors (U+180B-180D/180F), invisible math
  // operators and deprecated format controls (U+2061-2064,
  // U+206A-206F), and combining marks beyond U+036F
  // (U+1AB0-1AFF, U+1DC0-1DFF, U+20D0-20FF, U+FE20-FE2F) --
  // all answered 404 live, and spellings carrying another
  // trigger moved one step only to the still-404 spelling
  // (/abVS.html -> /abVS/, /feVSed.xml -> /feVSed/,
  // /vi-vn/abVSout/ -> /vi/abVSout/). Strip them exactly like
  // the invisible set above; press/api clean-into and
  // _-segment guards and sensitive rule-102 answers are
  // inherited from unicodeRedirect (/reVSadme.md -> /,
  // /packaVSge.json -> /package.json).
  const INVISIBLE = /%(?:e2%80%(?:8b|8c|8d|8e|8f|aa|ab|ac|ad|ae)|ef%bb%bf|c2%ad|e2%81%(?:a0|a1|a2|a3|a4|a6|a7|a8|a9|aa|ab|ac|ad|ae|af)|e1%a0%(?:8b|8c|8d|8e|8f)|cc%[89ab][0-9a-f]|cd%[89a][0-9a-f]|d8%9c|e1%85%(?:9f|a0)|e1%9e%(?:b4|b5)|e3%85%a4|ef%be%a0|ef%b8%(?:8[0-9a-f]|a[0-9a-f])|ef%bf%(?:b[0-9a-f]|c[0-9a-f]|d[0-9a-d])|e1%(?:aa%b[0-9a-f]|ab%[89ab][0-9a-f])|e1%b7%[89ab][0-9a-f]|e2%83%(?:9[0-9a-f]|[ab][0-9a-f]))|%f3%a0%(?:80%(?:81|[ab][0-9a-f])|81%[89ab][0-9a-f]|8[456]%[89ab][0-9a-f]|87%(?:[89a][0-9a-f]|b[0-9a-f]))/gi;
  const SPACELIKE = /%(?:c2%a0|e2%80%(?:80|81|82|83|84|85|86|87|88|89|8a|af)|e3%80%80|e1%9a%80)+/gi;
  const clean = (x) => {
    x = x.replace(/%ef%(?:bc%[89a-f][0-9a-f]|bd%[89][0-9a-f])/gi, (m) => {
      const b = m.toLowerCase().split("%").filter(Boolean)
        .map((h) => parseInt(h, 16));
      const cp = ((b[0] & 0x0f) << 12) | ((b[1] & 0x3f) << 6) | (b[2] & 0x3f);
      return cp >= 0xff01 && cp <= 0xff5e
        ? String.fromCharCode(cp - 0xfee0) : m;
    });
    x = x.replace(INVISIBLE, "");
    // separator-lookalike-2026-12-21: Unicode separator
    // lookalikes between slug words -- dashes/minus/ties/tilde
    // (U+2010-2017, U+2212, U+2043, U+2053, U+2E17, U+2E3A/
    // 2E3B, U+301C, U+3030, U+FE58, U+FE63, U+203F, U+2040,
    // U+2054, U+02DC, U+223C), curly quotes (U+2018/2019/201C/
    // 201D), dot/bullet/multiplication separators (U+00B7,
    // U+2022, U+2027, U+30FB, U+FF65, U+2219, U+22C5, U+00D7,
    // U+2715) and slash lookalikes (U+2044, U+2215, U+29F5-
    // 29F8, U+FE68, U+2571) -- all answered 404 live, and
    // spellings carrying another trigger moved one step only
    // to the still-404 spelling (/get\u2013involved.html ->
    // /get\u2013involved/, /vi-vn/get\u2013involved/ ->
    // /vi/get\u2013involved/). No sitemap URL is non-ASCII
    // (4,625 loc, 0), so dash/dot/quote lookalike runs (with
    // any hugging ASCII hyphens) become one hyphen exactly
    // like the space-like family below (edge runs stripped,
    // hyphen hugging a dot removed) and slash lookalikes
    // become a real separator. press/api clean-into
    // (/press\u2013/ -> press) and _-segment guards are
    // inherited from unicodeRedirect.
    const DASHLIKE = /(?:-|%(?:e2%80%(?:9[0-9a-d]|a2|a7|bf)|e2%81%(?:80|83|93|94)|e2%88%(?:92|99|bc)|e2%8b%85|e2%9c%95|e2%b8%(?:97|ba|bb)|e3%(?:80%(?:9c|b0)|83%bb)|ef%b9%(?:98|a3)|ef%bd%a5|c2%b7|c3%97|cb%9c))+/gi;
    const SLASHLIKE = /%(?:e2%81%84|e2%88%95|e2%a7%b[5-8]|ef%b9%a8|e2%95%b1)/gi;
    x = x.replace(SLASHLIKE, "/").replace(DASHLIKE, "-");
    // space-like -> hyphen, but a hyphen hugging a dot is junk
    // (/feed NBSP .xml -> /feed.xml, /get NBSP involved.html ->
    // /get-involved.html, then the html step finishes it)
    return x.replace(SPACELIKE, "-").replace(/-\./g, ".")
      .replace(/\.-/g, ".").replace(/^-+|-+$/g, "");
  };
  const stripped = seg.map(clean).join("/").split("/").filter(Boolean);
  if (stripped.join("/") === seg.join("/")) return null;
  if (stripped.includes("press") || stripped[0] === "api" ||
      stripped.some((x) => x.startsWith("_"))) return null;
  if (!stripped.length) return "/";
  let out = "/" + stripped.join("/");
  if (!out.includes("%")) out = out.toLowerCase();
  const last = stripped[stripped.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// segment-junk-2026-12-21: copy-paste junk on path segments --
// encoded whitespace at a segment edge (/about%20/, /%20about/,
// /vi%20/about/, /feed.xml%20, /about%20.php) and semicolon path
// parameters (/about;jsessionid=abc, /vi/about;foo/) -- all
// answered 404 live, and /vi-vn/about%20/ + /about%20.php
// redirected one step only to the still-404 junk spelling. No
// sitemap URL contains % or ; (4,625 loc, 0/0), so strip the junk
// from every segment onto the canonical URL in the same single
// redirect as slash/case/locale/html/alias canonicalisation:
// directory pages gain their slash, files/404/offline stay bare,
// index -> its directory. Sensitive root variants keep their
// rule-102 answers via the junk-stripped sensitive key below.
// api/ and press/ paths are never touched.
function junkRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  // encoded-ws-control-2026-12-21: encoded whitespace BETWEEN
  // words (/get%20involved/, /privacy%20policy/, /vi/get%20
  // involved/, /get%09involved/, /get%0ainvolved/, /get%20%20
  // involved/, /get-%20involved/) and encoded C0/DEL control
  // characters anywhere (/about%7f/, /%7fabout/, /ab%7fout/,
  // /about%01/, /about%08/, /about%0b/, /about%1f/, /vi/about
  // %7f/) all answered 404 live; spellings carrying another
  // trigger moved one step only to the still-404 junk spelling
  // (/get%20involved.html, /vi-vn/get%20involved/, /feed%7f.xml,
  // /about%7f.html, /README%7f.md). Edge whitespace already
  // stripped above. No sitemap URL contains % (4,625 loc, 0), so
  // a whitespace run (%20/%09/%0a/%0b/%0c/%0d) becomes one hyphen
  // exactly like the Unicode space-like family (a hyphen hugging
  // a dot or a segment edge is junk), and the remaining C0/DEL
  // controls (%00-%08/%0e-%1f/%7f) are stripped. Combined into
  // the same single redirect as slash/case/locale/dup-lang/
  // underscore/hyphen/html/alias/query canonicalisation;
  // sensitive root variants keep their rule-102 answers via the
  // junk-stripped sensitive key below. api/ and press/ paths are
  // never touched, including spellings that would clean into
  // them (the stripped check below returns null for those).
  const WS = /(?:%20|%09|%0a|%0b|%0c|%0d)+/gi;
  const CTRL = /%(?:0[0-8]|0e|0f|1[0-9a-f]|7f)/gi;
  const clean = (x) => {
    x = x.replace(/;.*$/, "");
    if (!/%(?:20|09|0[0-9a-f]|1[0-9a-f]|7f)/i.test(x)) return x;
    return x.replace(CTRL, "").replace(WS, "-")
      .replace(/-\./g, ".").replace(/\.-/g, ".")
      .replace(/^-+|-+$/g, "");
  };
  const stripped = seg.map(clean).filter(Boolean);
  if (stripped.join("/") === seg.join("/")) return null;
  if (stripped.includes("press") || stripped[0] === "api") return null;
  if (!stripped.length) return "/";
  let out = "/" + stripped.join("/");
  // junk was the only % keeping case canonicalisation off
  // (/ABOUT%20/, /FEED.XML%20): every canonical URL is lowercase.
  if (!out.includes("%")) out = out.toLowerCase();
  const last = stripped[stripped.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// punct-junk-2026-12-21: punctuation junk on path segments, raw
// (/about+/, /about:/, /about@/, /about|/, /about^/, /about(/,
// /about,/, /about=/, /about&/, /about$/, /about!/, /about'/,
// /~about/, /get+involved/, /get~involved/, /vi/about+/,
// /academy/catalog+/, /login+/, /feed.xml!, /about.html+) and
// percent-encoded (/about%3b/, /about%3f/, /about%23/,
// /about%2b/, /about%3a/, /about%40/, /about%7c/, /about%26/,
// /about%24/, /about%21/, /about%27/, /about%2c/, /about%3d/,
// /about%22/, /about%3c/, /about%5b/, /about%60/, /about%2a/,
// /login%2b/) all answered 404 live (POST /about+/ 405), and
// spellings carrying another trigger moved one step only to the
// still-404 junk spelling (/ABOUT+/ -> /about+/, /about+.html ->
// /about+/, /vi-vn/about+/ -> /vi/about+/, /README.md+ ->
// /readme.md+). Sitemap paths carry only alphanumerics, "/" and
// "-" (4,625 loc), so no canonical URL contains any of these
// characters: in dotless segments a punctuation run becomes one
// hyphen (edge runs stripped, all-junk segments dropped), in
// dotted file segments punctuation is removed, and encoded
// ;/?/# terminate the segment exactly like their raw forms.
// Combined into the same single redirect as slash/case/locale/
// dup-lang/underscore/hyphen/html/alias/query canonicalisation;
// sensitive root variants keep their rule-102 answers via the
// punctuation-stripped sensitive key below. Double-encoded forms
// (/about%252b/) and segments starting with "_" (_headers) stay
// untouched. api/ and press/ paths are never touched.
function punctRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (seg.includes("press") || seg[0] === "api" ||
      seg.some((x) => x.startsWith("_"))) return null;
  const clean = (x) => {
    x = x.replace(/%(?:3b|3f|23).*$/i, "")
      .replace(/%(?:21|22|24|26|27|28|29|2a|2b|2c|3a|3c|3d|3e|40|5b|5d|5e|60|7b|7c|7d|7e)/gi,
        (m) => String.fromCharCode(parseInt(m.slice(1), 16)));
    if (x.includes("."))
      return x.replace(/[+:@|^(),=&$!'"<>[\]{}`*#?;~]+/g, "");
    return x.replace(/[+:@|^(),=&$!'"<>[\]{}`*#?;~]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };
  const stripped = seg.map(clean).filter(Boolean);
  if (stripped.join("/") === seg.join("/")) return null;
  if (stripped.includes("press") || stripped[0] === "api") return null;
  if (!stripped.length) return "/";
  let out = "/" + stripped.join("/");
  if (!out.includes("%")) out = out.toLowerCase();
  const last = stripped[stripped.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// underscore-slug-2026-12-21: underscore spellings of hyphenated
// directory pages (/about_us/, /vi/about_us/, /get_involved/,
// /get_involved/volunteer/, /privacy_policy/, /sign_in/) all
// answered 404 live, and /ABOUT_US/ + /about_us.html +
// /vi-vn/about_us/ + /vi/vi/about_us/ redirected one step only to
// the still-404 underscore spelling. No sitemap URL contains an
// underscore (4,625 loc, 0; 4,061 carry a hyphen), so map
// underscores to hyphens in dotless segments onto the canonical
// URL in the same single redirect as slash/case/locale/dup-lang/
// html/alias canonicalisation: directory pages gain their slash,
// files/404/offline stay bare, index -> its directory. Segments
// starting with "_" (_headers, _redirects) and dotted file names
// are never touched. api/ and press/ paths are never touched.
function underscoreRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (seg.includes("press") || seg[0] === "api" ||
      seg.some((x) => x.startsWith("_"))) return null;
  const mapped = seg.map((x) => x.includes(".") ? x :
    x.replace(/_+/g, "-").replace(/^-+|-+$/g, ""));
  if (mapped.join("/") === seg.join("/") || mapped.some((x) => !x))
    return null;
  let out = "/" + mapped.join("/");
  const last = mapped[mapped.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// double-hyphen-2026-12-21: repeated-hyphen spellings of hyphenated
// directory pages (/get--involved/, /vi/get--involved/,
// /ar/lead--sources/, /where--we--work/, /get---involved/,
// /sign--in/, /privacy--policy/) all answered 404 live, and
// /GET--INVOLVED/ + /get--involved.html + /vi-vn/get--involved/ +
// /vi/vi/get--involved/ redirected one step only to the still-404
// double-hyphen spelling. No sitemap URL contains "--" (4,625 loc,
// 0) and none has a segment starting or ending with "-", so collapse
// hyphen runs in dotless segments onto the canonical URL in the same
// single redirect as slash/case/locale/dup-lang/html/alias
// canonicalisation: directory pages gain their slash, files/404/
// offline stay bare, index -> its directory. Segments starting with
// "_" (_headers, _redirects) and dotted file names are never touched.
// api/ and press/ paths are never touched.
function hyphenRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (seg.includes("press") || seg[0] === "api" ||
      seg.some((x) => x.startsWith("_"))) return null;
  const mapped = seg.map((x) => x.includes(".") ? x :
    x.replace(/-{2,}/g, "-").replace(/^-+|-+$/g, ""));
  if (mapped.join("/") === seg.join("/") || mapped.some((x) => !x))
    return null;
  let out = "/" + mapped.join("/");
  const last = mapped[mapped.length - 1];
  if (last === "index") out = out.slice(0, -5) || "/";
  else if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// index-default-2026-12-21: trailing index/default spellings of
// directory pages (/about/index/, /vi/about/default/,
// /academy/catalog/index/, /about/index/index/) were handled only
// by Pages' own 308 for index -- chaining when the directory is an
// alias or needs canonicalisation (/login/index/ -> /login/ ->
// dashboard, /feed/index/ -> /feed/ -> feed.xml, /home/index/ ->
// /home/ -> /, /ABOUT/INDEX/ and /vi-vn/about/index/ one step to
// the still-chaining spelling) -- while /X/default/ answered 404
// live outside the root/language home. No sitemap URL contains
// /index/ or /default/ (4,625 loc, 0), so strip trailing
// index/default segments (repeated included) onto the canonical
// directory URL in the same single redirect as slash/case/locale/
// dup-lang/underscore/hyphen/html/alias canonicalisation:
// directory pages gain their slash, files/404/offline stay bare.
// api/ and press/ paths are never touched.
function indexRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (seg.includes("press") || seg[0] === "api") return null;
  let end = seg.length;
  while (end > 0 && (seg[end - 1] === "index" || seg[end - 1] === "default"))
    end--;
  if (end === seg.length) return null;
  const rest = seg.slice(0, end);
  if (!rest.length) return "/";
  let out = "/" + rest.join("/");
  const last = rest[rest.length - 1];
  if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// amp-suffix-2026-12-21: trailing /amp/ spellings of directory
// pages (/about/amp/, /vi/about/amp/, /academy/catalog/amp/,
// /amp/ and /vi/amp/ for the homes) answered 404 live, and
// canonicalisation only moved one step to that 404 (/ABOUT/AMP/,
// /vi-vn/about/amp/, /about_us/amp/, /about/amp.html). The site
// has no AMP edition and no sitemap URL contains /amp/ (4,625
// loc, 0), so strip trailing amp segments (repeated, and mixed
// with index/default) onto the canonical directory URL in the
// same single redirect as slash/case/locale/dup-lang/underscore/
// hyphen/html/index/alias canonicalisation: directory pages gain
// their slash, files/404/offline stay bare. api/ and press/
// paths are never touched.
function ampRedirect(pathname) {
  const seg = pathname.split("/").filter(Boolean);
  if (!seg.length) return null;
  if (seg.includes("press") || seg[0] === "api") return null;
  // print-embed-suffix-2026-12-21: trailing /print/ and /embed/
  // spellings answered 404 live the same way /amp/ did (/about/print/,
  // /vi/about/print/, /print/ and /vi/print/ for the homes,
  // /about/embed/, /academy/catalog/print/), and canonicalisation
  // only moved one step to that 404 (/ABOUT/PRINT/, /vi-vn/about/print/,
  // /about_us/print/, /about/print.html, /articles/print/ via
  // _redirects to /updates/print/). The site has no print or embed
  // edition and no sitemap URL contains /print/ or /embed/ (4,625
  // loc, 0), so strip trailing print/embed segments (repeated, and
  // mixed with amp/index/default) in this same single redirect.
  // wp-legacy-2026-12-21: WordPress-era spellings answered 404
  // live (/wp-json/, /wp-json/wp/v2/posts, /wp-admin/, /wp-content/,
  // /wp-includes/, /about/trackback/, /about/comment-page-1/,
  // /about/attachment/, /about/comments/, /comments/), and
  // canonicalisation moved one step to that 404 (/WP-JSON/,
  // /ABOUT/TRACKBACK/, /vi-vn/about/trackback/, /articles/trackback/
  // via _redirects, /about/trackback/amp/). This site is not
  // WordPress and no sitemap URL contains wp-json/wp-admin/
  // wp-content/wp-includes/trackback/comment/attachment (4,625
  // loc, 0), so: wp-json lands on the real JSON feed, wp-admin/
  // wp-signup/wp-activate on the dashboard (like wp-login),
  // wp-content/wp-includes/xmlrpc/wp-cron on the language home,
  // and trailing trackback/comment/comments/attachment/
  // comment-page-N segments strip onto the page itself, mixed
  // with amp/print/embed/feed/page/index/default, one redirect.
  const wpLang = ALIAS_LANGS.includes(seg[0]) ? seg[0] : "";
  const wpRest = wpLang ? seg.slice(1) : seg;
  const wpHome = wpLang ? "/" + wpLang + "/" : "/";
  if (wpRest[0] === "wp-json") return wpHome + "feed.json";
  if (wpRest[0] === "wp-admin" || wpRest[0] === "wp-signup" ||
      wpRest[0] === "wp-activate") return "/academy/dashboard/";
  if (wpRest[0] === "wp-content" || wpRest[0] === "wp-includes" ||
      wpRest[0] === "xmlrpc" || wpRest[0] === "wp-cron")
    return wpHome;
  const SUFFIX = ["amp", "print", "embed", "trackback",
    "comment", "comments", "attachment"];
  const isCommentPage = (t) => /^comment-page-\d+$/.test(t);
  // feed-page-suffix-2026-12-21: trailing per-page feed and
  // pagination spellings (/about/feed/, /vi/about/feed/,
  // /about/rss/, /about/atom/, /updates/page/1/, /page/1/,
  // /vi/page/1/, /about/page/, /page/) answered 404 live, and
  // /articles/page/1/ chained through _redirects to that 404.
  // The site has no per-page feed and no pagination, and no
  // sitemap URL contains /feed/, /rss/, /atom/ or /page/ (4,625
  // loc, 0), so strip those trailing segments (page plus its
  // number, repeated, mixed with amp/print/embed/index/default)
  // in this same single redirect. A feed/rss/atom segment that
  // IS the page (root or language level: /feed/, /vi/rss/) keeps
  // landing on its real .xml file, never on the home page.
  const FEEDSEG = ["feed", "rss", "atom"];
  const isPageNum = (e) => e >= 2 && /^\d+$/.test(seg[e - 1]) &&
    seg[e - 2] === "page";
  if (!SUFFIX.includes(seg[seg.length - 1]) &&
      !FEEDSEG.includes(seg[seg.length - 1]) &&
      !isCommentPage(seg[seg.length - 1]) &&
      seg[seg.length - 1] !== "page" && !isPageNum(seg.length))
    return null;
  let end = seg.length, feedSeg = null;
  while (end > 0) {
    if (isPageNum(end)) { end -= 2; continue; }
    const t = seg[end - 1];
    if (SUFFIX.includes(t) || t === "index" || t === "default" ||
        t === "page" || isCommentPage(t)) { end--; continue; }
    if (FEEDSEG.includes(t)) {
      const before = seg.slice(0, end - 1);
      if (!before.length ||
          (before.length === 1 && ALIAS_LANGS.includes(before[0]))) {
        feedSeg = t; end--; continue;
      }
      end--; continue;
    }
    break;
  }
  const rest = seg.slice(0, end);
  if (feedSeg && (!rest.length ||
      (rest.length === 1 && ALIAS_LANGS.includes(rest[0]))))
    return (rest.length ? "/" + rest[0] : "") + "/" + feedSeg + ".xml";
  if (!rest.length) return "/";
  let out = "/" + rest.join("/");
  const last = rest[rest.length - 1];
  if (last !== "404" && last !== "offline" && !last.includes("."))
    out += "/";
  return out;
}
// English alias slash forms (/login/) normally fall to _redirects;
// when this middleware is already redirecting (html/locale/case),
// resolve them here too so /login.html lands in ONE redirect.
function chainAlias(url) {
  const chained = aliasRedirect(url);
  if (chained) return chained;
  // amp-splat-chain-2026-12-21: English news/blog/articles splats
  // live in _redirects, so a middleware redirect landing on one
  // (/articles/amp/ -> /articles/, /ARTICLES/ -> /articles/) chained
  // through _redirects to /updates/. Resolve the splat here too --
  // chainAlias only runs when this middleware is already
  // redirecting, so bare /articles/ still falls to _redirects.
  const seg0 = url.pathname.split("/").filter(Boolean);
  if (seg0.length && ALIAS_SPLAT.includes(seg0[0]))
    return "/updates/" + seg0.slice(1).join("/") +
      (seg0.length > 1 && url.pathname.endsWith("/") ? "/" : "");
  const seg = url.pathname.split("/").filter(Boolean);
  if (seg.length === 1 && ALIAS_MAP[seg[0]]) return "/" + ALIAS_MAP[seg[0]];
  return null;
}

// legacy-query-2026-12-21: legacy rendering-format query spellings
// of canonical pages (/about/?amp=1, /?amp=1, /vi/about/?output=amp,
// /about/?print=1, /about/?format=json, /about/?view=print,
// /about/?tmpl=component) all answered 200 with duplicate content
// live, and path canonicalisation kept the junk parameter
// (/ABOUT/?amp=1 -> /about/?amp=1, /about.html?amp=1 likewise).
// No sitemap URL carries a query string (4,625 loc, 0 with ?) and
// the site's own parameters are q/as/send/via/code/affiliate/v --
// none of these names -- so strip the legacy rendering parameters
// in the same single redirect as slash/case/locale/html/alias
// canonicalisation, preserving every other parameter. Machine
// files (dotted last segment), api/ and press/ are never touched.
function stripLegacyQuery(url) {
  const seg = url.pathname.split("/").filter(Boolean);
  if (seg[0] === "api" || seg.includes("press")) return false;
  const last = seg[seg.length - 1] || "";
  if (last.includes(".") &&
      !/\.(html|htm|php|asp|aspx|jsp|shtml|cfm|cgi|pl)$/.test(last))
    return false; // real machine files keep their query untouched
  const legacy = { amp: null, output: ["amp", "1"],
    print: ["1", "true", "yes"],
    format: ["json", "html", "amp", "print"],
    view: ["print"], tmpl: ["component"] };
  // tracking-query-2026-12-21: third-party click-id and legacy
  // session parameters (gclid/fbclid/msclkid/ttclid/mc_cid/_ga/
  // srsltid/igshid/PHPSESSID/jsessionid ...) all answered 200 with
  // duplicate content live. The site runs no ads and uses none of
  // these names (own parameters q/as/send/via/code/affiliate/v,
  // utm_* kept for campaign attribution), so strip the whole
  // click-id/session family in the same single redirect; machine
  // files, api/ and press/ stay untouched via the guard above.
  const tracking = new Set(["gclid", "dclid", "gbraid", "wbraid",
    "fbclid", "msclkid", "ttclid", "twclid", "li_fat_id", "mc_cid",
    "mc_eid", "_ga", "_gl", "yclid", "igshid", "srsltid", "epik",
    "rdt_cid", "vero_id", "oly_anon_id", "oly_enc_id", "_hsenc",
    "_hsmi", "mkt_tok", "rb_clickid", "s_cid", "phpsessid",
    "jsessionid", "asp.net_sessionid", "cfid", "cftoken"]);
  // cms-query-2026-12-21: legacy CMS/referral query parameters
  // (ref/source/sid/session/sessionid/lang/locale plus the
  // WordPress set p/page/s/cat/tag/author/m/post_type/feed/
  // preview/withoutcomments/replytocom/amp_action) all answered
  // 200 with duplicate content live, and path canonicalisation
  // carried them through (/ABOUT/?ref=x -> /about/?ref=x,
  // /login/?ref=x -> /academy/dashboard/?ref=x). The site uses
  // none of these names (own parameters q/as/send/via/code/
  // affiliate/v, utm_* kept; grep of build source = 0), and
  // lang/locale are ignored rather than honoured, so strip the
  // whole family in the same single redirect; machine files,
  // api/ and press/ stay untouched via the guard above.
  const cms = new Set(["ref", "source", "sid", "session",
    "sessionid", "lang", "locale", "p", "page", "s", "cat",
    "tag", "author", "m", "post_type", "feed", "preview",
    "withoutcomments", "replytocom", "amp_action"]);
  // malformed-query-2026-12-21: empty/malformed query spellings
  // of canonical pages (/about/?, /about/?&, /about/?=x,
  // /about/?utm_source=x&&utm_medium=y, /about/?&utm_source=x,
  // /about/?utm_source=x;utm_medium=y) all answered 200 with
  // duplicate content live, and path canonicalisation carried
  // the junk through (/ABOUT/?& -> /about/?&). No sitemap URL
  // carries a query string and no own parameter (q/as/send/via/
  // code/affiliate/v, utm_*) is ever empty-keyed or separator-
  // padded, so drop empty segments and empty keys, treat a
  // semicolon before key= as the legacy separator it is, and
  // clear a bare trailing ? -- in the same single redirect as
  // the families below, preserving every real parameter in
  // order. Machine files, api/ and press/ stay untouched via
  // the guard above; a flag (?q) and empty value (?q=) are real
  // parameters and stay.
  let changed = false;
  const rawQuery = url.search.slice(1);
  if (rawQuery === "" && url.href.split("#")[0].endsWith("?")) {
    url.search = "";
    changed = true;
  } else if (rawQuery !== "") {
    const cleaned = rawQuery
      .replace(/;(?=[A-Za-z_][A-Za-z0-9_.-]*=)/g, "&")
      .split("&")
      .map((part) => part.replace(/^;+|;+$/g, ""))
      .filter((part) => part !== "" && !part.startsWith("="))
      .join("&");
    if (cleaned !== rawQuery) {
      url.search = cleaned;
      changed = true;
    }
  }
  // query-key-case-2026-12-21: non-canonical spellings of the
  // site's own kept parameters (UTM_SOURCE/Utm_Medium/Q/CODE/VIA/
  // AFFILIATE/V/AS/SEND, percent-encoded %75tm_source/utm%5Fsource/
  // %71) all answered 200 with duplicate content live, path
  // canonicalisation carried them through (/ABOUT/?UTM_SOURCE=x,
  // /login/?UTM_SOURCE=x), and duplicates (utm_source=a&
  // UTM_SOURCE=b, q=a&Q=b) likewise. Own parameters are single-
  // valued and read by exact lowercase name, utm_* kept lowercase
  // for attribution, so respell known keys to canonical lowercase
  // (decoding percent-escapes), keep the first occurrence and
  // drop later duplicates, preserving values byte-for-byte and
  // order, in the same single redirect. Unknown parameters,
  // machine files, api/ and press/ stay untouched.
  if (url.search !== "") {
    // query-value-2026-12-21: the remaining own parameters
    // (sent/subscribed/title/url, read by site.js exactly like
    // q/as/send/via) kept non-canonical key spellings live
    // (?SENT=1, ?SUBSCRIBED=1, /search/?TITLE=lead all 200),
    // empty or blank own/utm values duplicated canonical pages
    // (?utm_source=, ?q=, ?q=%20, ?code=, ?as= all 200), and the
    // enumerated result values are matched exactly in site.js
    // (send === "failed", via === "newsletter"), so ?send=FAILED
    // showed no error and ?via=NEWSLETTER misattributed it.
    // Join sent/subscribed/title/url to the own set, drop own/utm
    // parameters whose value is empty or whitespace-only, and
    // respell send=failed / via=newsletter values to lowercase,
    // in the same single redirect. Unknown parameters, machine
    // files, api/ and press/ stay untouched.
    const own = new Set(["q", "as", "send", "via", "code",
      "affiliate", "v", "sent", "subscribed", "title", "url"]);
    const seen = new Set();
    const parts = [];
    let respelled = false;
    for (const part of url.search.slice(1).split("&")) {
      const eq = part.indexOf("=");
      const rawKey = eq === -1 ? part : part.slice(0, eq);
      let decoded = rawKey;
      try { decoded = decodeURIComponent(rawKey.replace(/\+/g, " ")); }
      catch { /* malformed escape: leave the segment alone */ }
      const canon = decoded.toLowerCase();
      if (own.has(canon) || canon.startsWith("utm_")) {
        if (seen.has(canon)) { respelled = true; continue; }
        seen.add(canon);
        const rawVal = eq === -1 ? "" : part.slice(eq + 1);
        let val = rawVal;
        try { val = decodeURIComponent(rawVal.replace(/\+/g, " ")); }
        catch { /* malformed escape: keep the raw value */ }
        if (val.trim() === "") { respelled = true; continue; }
        const enumVal = (canon === "send" &&
            val.toLowerCase() === "failed") ? "failed"
          : (canon === "via" &&
            val.toLowerCase() === "newsletter") ? "newsletter"
          : null;
        if (rawKey !== canon || (enumVal !== null && rawVal !== enumVal)) {
          parts.push(canon + "=" + (enumVal ?? rawVal));
          respelled = true;
          continue;
        }
      }
      parts.push(part);
    }
    if (respelled) {
      url.search = parts.join("&");
      changed = true;
    }
  }
  for (const key of [...url.searchParams.keys()]) {
    if (!url.searchParams.has(key)) continue;
    if (tracking.has(key.toLowerCase()) || cms.has(key.toLowerCase())) {
      url.searchParams.delete(key);
      changed = true;
      continue;
    }
    const rule = legacy[key.toLowerCase()];
    if (rule === undefined) continue;
    if (rule === null ||
        rule.includes((url.searchParams.get(key) || "").toLowerCase())) {
      url.searchParams.delete(key);
      changed = true;
    }
  }
  return changed;
}

const SECURE_HEADERS = {
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};
function secureRedirect(url, status) {
  return new Response(null, { status,
    headers: { location: url.toString(), ...SECURE_HEADERS } });
}

// root-file-404-2026-12-24 (QT73p104 ban 2): /README.md and
// /.gitignore exist as static assets and _redirects cannot
// emit 404, so the old 301 -> / masked them with a soft
// redirect. Answer a real 404 here instead (middleware runs
// ahead of static assets and _redirects), serving the
// branded 404 page body when ASSETS can supply it and a
// plain-text 404 otherwise. Status is 404 either way, for
// every method; HEAD gets headers only.
async function sensitiveNotFound(context, url) {
  const head = context.request.method === "HEAD";
  try {
    const asset = context.env && context.env.ASSETS
      ? await context.env.ASSETS.fetch(
          new Request(new URL("/404.html", url),
                      { method: "GET" }))
      : null;
    if (asset && (asset.status === 200 || asset.status === 404)) {
      const body = await asset.arrayBuffer();
      if (body.byteLength) {
        const headers = new Headers(asset.headers);
        for (const h of ["location", "etag", "content-length",
                         "content-encoding"])
          headers.delete(h);
        if (!headers.has("content-type"))
          headers.set("content-type", "text/html; charset=utf-8");
        headers.set("content-length", String(body.byteLength));
        headers.set("cache-control", "no-store");
        headers.set("x-robots-tag", "noindex");
        for (const [k, v] of Object.entries(SECURE_HEADERS))
          headers.set(k, v);
        return new Response(head ? null : body,
          { status: 404, statusText: "Not Found", headers });
      }
    }
  } catch { /* fall through to the plain-text 404 */ }
  const text = "404 Not Found\n";
  return new Response(head ? null : text,
    { status: 404, statusText: "Not Found",
      headers: { "content-type": "text/plain; charset=utf-8",
                 "content-length": String(text.length),
                 "cache-control": "no-store",
                 "x-robots-tag": "noindex",
                 ...SECURE_HEADERS } });
}

const UTIL_HEADER_CSS = ".util a{min-height:44px}.util a[href^=\"mailto:\"]:not(.u-mail)::before,.util .u-mail::before{content:\"\";width:16px;height:16px;flex:none;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f3c98a' stroke-width='2'%3E%3Crect x='3' y='5' width='18' height='14' rx='2'/%3E%3Cpath d='m3 7 9 6 9-6'/%3E%3C/svg%3E\") center/contain no-repeat}.util .u-lang{border:1px solid rgba(243,201,138,.5);border-radius:999px;padding-inline:12px;gap:6px}.util .u-lang::before{content:\"\";width:16px;height:16px;flex:none;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f3c98a' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M3 12h18'/%3E%3Cpath d='M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z'/%3E%3C/svg%3E\") center/contain no-repeat}.util .u-lang::after{margin-inline-start:2px;padding-inline-end:15px;font-size:.72rem;letter-spacing:.05em;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23f3c98a' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='m5 9 7 7 7-7'/%3E%3C/svg%3E\") right center/11px no-repeat}html[dir=\"rtl\"] .util .u-lang::after{background-position:left center}html[lang^=\"en\"] .util .u-lang::after{content:\"EN\"}html[lang^=\"vi\"] .util .u-lang::after{content:\"VI\"}html[lang^=\"zh\"] .util .u-lang::after{content:\"ZH\"}html[lang^=\"hi\"] .util .u-lang::after{content:\"HI\"}html[lang^=\"es\"] .util .u-lang::after{content:\"ES\"}html[lang^=\"fr\"] .util .u-lang::after{content:\"FR\"}html[lang^=\"ar\"] .util .u-lang::after{content:\"AR\"}html[lang^=\"bn\"] .util .u-lang::after{content:\"BN\"}html[lang^=\"pt\"] .util .u-lang::after{content:\"PT\"}html[lang^=\"ru\"] .util .u-lang::after{content:\"RU\"}html[lang^=\"ur\"] .util .u-lang::after{content:\"UR\"}html[lang^=\"id\"] .util .u-lang::after{content:\"ID\"}.util-in{flex-wrap:nowrap}.util .u-mail{flex:none;gap:6px}.util .u-note{flex:1;text-align:center;padding-inline:14px;min-width:0}.util .u-right{flex:none;align-items:center}.util .u-lang-wrap{position:relative;display:inline-flex}.util .u-lang{cursor:pointer;list-style:none}.util .u-lang::-webkit-details-marker{display:none}.util .u-lang-menu{position:absolute;inset-inline-end:0;top:calc(100% + 8px);z-index:90;display:grid;min-width:190px;padding:8px;background:var(--green-deep,#0e3524);border:1px solid rgba(243,201,138,.55);border-radius:14px;box-shadow:0 18px 40px rgba(0,0,0,.35)}.util .u-lang-menu[hidden]{display:none}.util .u-lang-menu a{display:flex;align-items:center;min-height:44px;padding-inline:12px;border-radius:9px;color:#f3c98a}.util .u-lang-menu a:hover,.util .u-lang-menu a:focus-visible{background:rgba(243,201,138,.16)}.util .u-lang-menu a[aria-current]{color:#fff;font-weight:800}@media(max-width:1024px){.util .u-note{display:none}.util .u-right{margin-inline-start:auto}}@media(max-width:640px){.util-in{padding:2px 16px;gap:10px}.util .u-mail{font-size:.78rem;min-width:0}.util .u-lang{flex:none}}.sub-btn{font-size:0}.sub-btn::after{content:\"\";display:inline-block;width:13px;height:13px;vertical-align:middle;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231a3c2a' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='m5 9 7 7 7-7'/%3E%3C/svg%3E\") center/contain no-repeat}.mm-sub-btn .chev{font-size:0;line-height:0}.mm-sub-btn .chev::after{content:\"\";display:inline-block;width:18px;height:18px;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231a3c2a' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='m5 9 7 7 7-7'/%3E%3C/svg%3E\") center/contain no-repeat}header.nav{background:var(--bg)!important;backdrop-filter:none!important}";
const UTIL_HEADER_JS = "(function(){var u=document.querySelector('.util-in');if(!u||u.querySelector('.u-lang-wrap'))return;var mail=u.querySelector('a[href^=\"mailto:\"]'),lang=u.querySelector('a[href=\"#languages\"]'),note=u.querySelector(':scope>span:not(.u-right)');if(note)note.classList.add('u-note');if(mail){mail.classList.add('u-mail');u.insertBefore(mail,u.firstChild);}if(!lang)return;lang.classList.add('u-lang');lang.setAttribute('aria-haspopup','true');lang.setAttribute('aria-expanded','false');lang.setAttribute('aria-controls','u-lang-menu');var wrap=document.createElement('span');wrap.className='u-lang-wrap';lang.parentNode.insertBefore(wrap,lang);wrap.appendChild(lang);var menu=document.createElement('div');menu.className='u-lang-menu';menu.id='u-lang-menu';menu.hidden=true;document.querySelectorAll('#languages a').forEach(function(a){var c=a.cloneNode(true);c.removeAttribute('class');menu.appendChild(c);});wrap.appendChild(menu);function close(){menu.hidden=true;lang.setAttribute('aria-expanded','false');}lang.addEventListener('click',function(e){e.preventDefault();var open=menu.hidden;menu.hidden=!open;lang.setAttribute('aria-expanded',open?'true':'false');});document.addEventListener('click',function(e){if(!wrap.contains(e.target))close();});document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!menu.hidden){close();lang.focus();}});})();";

// machine-range-2026-12-22: single-range responder shared
// by the feed block and the root machine-file block below.
// Returns null when Range must be ignored (absent,
// malformed, multi-range, or If-Range validator mismatch),
// a 416 when the single range is unsatisfiable, else 206.
function machineRangeResponse(request, bytes, baseHeaders) {
  const range = request.headers.get("range");
  if (!range) return null;
  const ifRange = request.headers.get("if-range");
  if (ifRange && ifRange.trim() !==
      (baseHeaders.get("etag") || "")) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  const len = bytes.length;
  let start, end;
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix === 0) return null;
    start = Math.max(0, len - suffix);
    end = len - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? len - 1
      : Math.min(Number(m[2]), len - 1);
  }
  const headers = new Headers(baseHeaders);
  headers.set("accept-ranges", "bytes");
  headers.delete("content-encoding");
  if (start >= len || end < start) {
    headers.set("content-range", "bytes */" + len);
    headers.set("content-length", "0");
    return new Response(null, { status: 416,
      statusText: "Range Not Satisfiable", headers });
  }
  const slice = bytes.subarray(start, end + 1);
  headers.set("content-range",
    "bytes " + start + "-" + end + "/" + len);
  headers.set("content-length", String(slice.length));
  return new Response(slice, { status: 206,
    statusText: "Partial Content", headers });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === "leadfreegeneration.com" || url.hostname === "www.leadfreegeneration.com") {
    url.hostname = "leadfreegeneration.org";
    url.protocol = "https:";
    stripLegacyQuery(url);
    return secureRedirect(url, 301);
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
  // 301 for GET/HEAD, 308 otherwise.
  // percent-encoded-path-2026-12-20: percent-encoded spellings of
  // canonical paths answered 200 with duplicate content live
  // (/%76i/, /academy%2fcatalog/, /sitemap%2exml), and encoded
  // /%52EADME.md + /%2egitignore served those files 200, bypassing
  // the rule-102 redirects (only a leading /%2f was 404). No
  // canonical URL contains % (sitemap 4,625 loc, 0 %), so decode
  // percent-encoded unreserved characters and slashes, then
  // collapse slashes and lowercase in the same single redirect
  // (alias targets resolved here too, no redirect chain). Other
  // encodings (%20, UTF-8) are left untouched. Sensitive root
  // files keep their exact rule-102 answers: the exact spellings
  // fall through, any variant of README/.gitignore redirects to
  // / like the canonical spelling, any other sensitive variant
  // redirects to its exact canonical spelling (404 there).
  const SENSITIVE = {
    "/readme.md": "/README.md", "/.gitignore": "/.gitignore",
    "/.git/config": "/.git/config", "/package.json": "/package.json",
    "/.env": "/.env", "/agents.md": "/AGENTS.md",
    "/memory.md": "/MEMORY.md",
  };
  // dot-segment-2026-12-20: dot-segment spellings (/./academy/,
  // /academy/./, /academy/../about/, /academy/., /..) answered 200
  // with duplicate content live. The URL parser silently resolves
  // them in url.pathname, so detect "." / ".." segments in the RAW
  // request path and redirect once to the resolved canonical path
  // (combined with the slash/case/percent canonicalisation below,
  // query preserved; 301 GET/HEAD, 308 otherwise). Encoded %2e
  // segments already 404 and stay untouched. A dot-segment spelling
  // of a sensitive root file is a variant, never the exact spelling.
  const rawPath = (context.request.url.match(/^https?:\/\/[^/]+(\/[^?#]*)?/) || [])[1] || "/";
  const hasDotSegment = rawPath.split("/").some((s) => s === "." || s === "..");
  // backslash-separator-2026-12-21: backslash-separator spellings
  // (/about\, /vi\about\, /academy\catalog\, /login\, /press\)
  // and percent-encoded %5c spellings (/about%5c, /vi%5cabout%5c,
  // /academy%5ccatalog, /login%5c, /sitemap.xml%5c) all answered
  // 404 live (POST /about\ answered 405), while spellings carrying
  // another canonicalisation trigger (/ABOUT\, /vi-vn\about\,
  // /about\amp\) already redirected correctly because the URL
  // parser turns raw backslashes into slashes in url.pathname.
  // Detect the raw backslash in the request path (like dot
  // segments above), decode %5c to a separator, and redirect once
  // to the canonical slash path combined with slash/case/locale/
  // html/alias/query canonicalisation; 301 GET/HEAD, 308 otherwise.
  // No sitemap URL contains a backslash or % (4,625 loc, 0). A
  // backslash spelling of a sensitive root file is a variant,
  // never the exact rule-102 spelling.
  const hasBackslash = rawPath.includes("\\");
  // encoded-dot-segment-2026-12-21: percent-encoded dot-segment
  // spellings (/%2e/about/, /about/%2e/, /vi/%2e%2e/about/,
  // /about/.%2e/about/, /academy/%2e/catalog/, /login/%2e/,
  // /%2e/, /vi/%2e/about/) all answered 404 live (POST 405), and
  // /articles/%2e/ redirected one step to /updates/%2e/ (still
  // 404), while plain dot segments already redirect. The URL
  // parser silently resolves %2e / %2e%2e / .%2e / %2e. segments
  // in url.pathname exactly like "." / "..", so canonical equals
  // url.pathname and no redirect triggers; the resolved path is
  // then 404'd by the asset layer. Detect encoded dot segments in
  // the RAW request path (like plain dot segments and backslash
  // above) and redirect once to the resolved canonical path,
  // combined with slash/case/locale/html/alias/query
  // canonicalisation; 301 GET/HEAD, 308 otherwise. No sitemap URL
  // contains % (4,625 loc, 0). An encoded-dot spelling of a
  // sensitive root file is a variant, never the exact rule-102
  // spelling. Triple-dot segments (%2e%2e%2e, ...) are not dot
  // segments and stay untouched.
  const hasEncodedDotSegment = rawPath.split("/").some((s) =>
    /^(?:\.|%2e){1,2}$/i.test(s) && /%2e/i.test(s));
  // double-encoded-2026-12-21: double-encoded spellings
  // (/%2561bout/, /about%252f, /get%2520involved/, /vi%252fabout/,
  // /feed%252exml, /%2576i/about/, /about%252ehtml, /login%252f,
  // /academy%252fcatalog/, /%252fabout/, /about%2520/) and
  // triple-encoded ones (/about%2525252f, /%25252561bout/) all
  // answered 404 live, and /vi-vn/%2561bout/ redirected one step
  // only to the still-404 double-encoded spelling. No sitemap URL
  // contains % (4,625 loc, 0), so unwrap %25XX layers (ASCII only,
  // at most four) back to the single-encoded spelling and let the
  // existing slash/case/locale/html/alias/query/junk/punct steps
  // finish in the same single redirect; dot segments the unwrap
  // creates (/%252e/about/, /about/%252e%252e/about/) are resolved
  // here because the URL parser never saw them. A spelling that
  // would clean into press/ or api/, or already sits under them,
  // stays untouched, as does one still carrying a literal %25
  // after unwrapping (/about%2525/ -> /about%25/ would only chain
  // to another 404). Sensitive root variants keep their rule-102
  // answers via the sensitive key below (/readme%252emd -> /,
  // /package%252ejson -> /package.json).
  let unwrapped = url.pathname;
  for (let i = 0; i < 4 && /%25[0-7][0-9a-f]/i.test(unwrapped); i++)
    unwrapped = unwrapped.replace(/%25([0-7][0-9a-f])/gi, "%$1");
  if (unwrapped !== url.pathname) {
    const probeSeg = unwrapped.replace(/%(?:2f|5c)/gi, "/")
      .replace(/%([0-9a-f]{2})/gi, (m, h) =>
        String.fromCharCode(parseInt(h, 16))).toLowerCase()
      .split("/").filter(Boolean);
    const rawSeg = url.pathname.split("/").filter(Boolean);
    if (probeSeg.includes("press") || probeSeg[0] === "api" ||
        rawSeg.includes("press") || rawSeg[0] === "api" ||
        /%25(?![0-9a-f]{2})/i.test(unwrapped))
      unwrapped = url.pathname;
  }
  // overlong-utf8-2026-12-21: overlong UTF-8 percent spellings
  // of ASCII characters -- two-byte (/about%c0%af, /%c0%afabout/,
  // /vi%c0%afabout/, /about%c0%9c, /feed%c0%aexml, /%c1%a1bout/,
  // /%c1%b6i/about/, /get%c0%adinvolved/, /get%c1%9finvolved/,
  // /get%c0%a0involved/, /login%c0%af, /academy%c0%afcatalog/,
  // /about%c0%aehtml), three-byte (/about%e0%80%af,
  // /feed%e0%80%aexml, /%e0%81%a1bout/) and four-byte
  // (/about%f0%80%80%af, /%f0%80%81%a1bout/) -- all answered 404
  // live, and spellings carrying another trigger moved one step
  // only to the still-404 overlong spelling (/vi-vn/%c1%a1bout/,
  // /about%c0%af?UTM_SOURCE=x). No sitemap URL contains %
  // (4,625 loc, 0), so fold each overlong sequence back to the
  // single percent-encoding of the same ASCII byte and let the
  // existing slash/case/locale/html/alias/query/junk/punct steps
  // finish in the same single redirect; dot segments the fold
  // creates are resolved below like the double-encoded ones. A
  // spelling that would clean into press/ or api/, or already
  // sits under them, stays untouched, as does one whose fold
  // creates a literal %25 (/about%c0%a52f -> /about%252f/ would
  // only chain to the double-encoded redirect). Sensitive root variants
  // keep their rule-102 answers via the sensitive key below
  // (/readme%c0%aemd -> /, /package%c0%aejson -> /package.json).
  let overlong = unwrapped.replace(
    /%(?:c[01]%[89ab][0-9a-f]|e0%8[01]%[89ab][0-9a-f]|f0%80%8[01]%[89ab][0-9a-f])/gi,
    (m) => {
      const b = m.split("%").filter(Boolean).map((h) => parseInt(h, 16));
      const cp = b.length === 2
        ? ((b[0] & 0x1f) << 6) | (b[1] & 0x3f)
        : b.length === 3
          ? ((b[0] & 0x0f) << 12) | ((b[1] & 0x3f) << 6) | (b[2] & 0x3f)
          : ((b[0] & 0x07) << 18) | ((b[1] & 0x3f) << 12) |
            ((b[2] & 0x3f) << 6) | (b[3] & 0x3f);
      return cp < 0x80 ? "%" + cp.toString(16).padStart(2, "0") : m;
    });
  if (overlong !== unwrapped) {
    const probeSeg = overlong.replace(/%(?:2f|5c)/gi, "/")
      .replace(/%([0-9a-f]{2})/gi, (m, h) =>
        String.fromCharCode(parseInt(h, 16))).toLowerCase()
      .split("/").filter(Boolean);
    const rawSeg = url.pathname.split("/").filter(Boolean);
    if (probeSeg.includes("press") || probeSeg[0] === "api" ||
        rawSeg.includes("press") || rawSeg[0] === "api" ||
        (/%25/i.test(overlong) && !/%25/i.test(unwrapped)))
      overlong = unwrapped;
  }
  // invalid-utf8-2026-12-21: percent-encoded bytes that are not
  // valid UTF-8 -- never-valid leads (/about%ff/, /%ffabout/,
  // /about%fe/, /about%f5/, /vi/about%ff/, /get%ffinvolved/,
  // /login%ff), lone continuation bytes (/about%80/, /ab%80out/),
  // truncated sequences (/about%c3/, /about%df/, /about%e2%82/),
  // bad continuations (/about%c3%28/ moved one step only to the
  // still-404 /about%c3/), surrogates (/about%ed%a0%80/) and
  // out-of-range four-byte forms (/about%f4%90%80%80/) -- all
  // answered 404 live (POST 405), and spellings carrying another
  // trigger moved one step only to the still-404 invalid spelling
  // (/vi-vn/about%ff/ -> /vi/about%ff/, /about%ff.html ->
  // /about%ff/, /feed%ff.xml -> /feed%ff/, /README%ff.md ->
  // /README%ff/). Malformed percent spellings (%zz, bare %) never
  // reach here: the edge answers 400 first. No sitemap URL
  // contains % (4,625 loc, 0), so drop each maximal run of
  // invalid bytes -- a hyphen when it sits between two letters/
  // digits, like the punctuation/whitespace junk families
  // (/get%ffinvolved/ -> /get-involved/), nothing at segment
  // edges or beside a dot (/feed%ff.xml -> /feed.xml) -- and let
  // the existing slash/case/locale/html/alias/query/junk/punct
  // steps finish in the same single redirect. Valid UTF-8
  // sequences stay byte-identical (/caf%c3%a9/ untouched), as do
  // overlong sequences, including ones the step above refused
  // under its press/api/%25 guards. A
  // spelling that would clean into press/ or api/, or already
  // sits under them, stays untouched. Sensitive root variants
  // keep their rule-102 answers via the sensitive key below
  // (/readme%ff.md -> /, /package%ff.json -> /package.json).
  let invalidUtf8 = overlong;
  if (/%[89a-f][0-9a-f]/i.test(overlong)) {
    const toks = [];
    for (let i = 0; i < overlong.length;) {
      const m = /^%([0-9a-f]{2})/i.exec(overlong.slice(i, i + 3));
      if (m) { toks.push({ t: m[0], b: parseInt(m[1], 16), bad: false }); i += 3; }
      else { toks.push({ t: overlong[i], b: null, bad: false }); i += 1; }
    }
    const cont = (j) => toks[j] && toks[j].b !== null &&
      toks[j].b >= 0x80 && toks[j].b <= 0xbf;
    for (let i = 0; i < toks.length;) {
      const b = toks[i].b;
      if (b === null || b < 0x80) { i += 1; continue; }
      let len = 0;
      // Overlong sequences belong to the step above, including
      // the ones it refused (press/api/%25 guards): never strip
      // their bytes here or the refusal is undone.
      if ((b === 0xc0 || b === 0xc1) && cont(i + 1)) len = 2;
      else if (b === 0xe0 && cont(i + 1) && toks[i + 1].b <= 0x81 && cont(i + 2)) len = 3;
      else if (b === 0xf0 && toks[i + 1] && toks[i + 1].b === 0x80 &&
        cont(i + 2) && toks[i + 2].b <= 0x81 && cont(i + 3)) len = 4;
      else if (b >= 0xc2 && b <= 0xdf && cont(i + 1)) len = 2;
      else if (b === 0xe0 && cont(i + 1) && toks[i + 1].b >= 0xa0 && cont(i + 2)) len = 3;
      else if (b >= 0xe1 && b <= 0xec && cont(i + 1) && cont(i + 2)) len = 3;
      else if (b === 0xed && cont(i + 1) && toks[i + 1].b <= 0x9f && cont(i + 2)) len = 3;
      else if ((b === 0xee || b === 0xef) && cont(i + 1) && cont(i + 2)) len = 3;
      else if (b === 0xf0 && cont(i + 1) && toks[i + 1].b >= 0x90 && cont(i + 2) && cont(i + 3)) len = 4;
      else if (b >= 0xf1 && b <= 0xf3 && cont(i + 1) && cont(i + 2) && cont(i + 3)) len = 4;
      else if (b === 0xf4 && cont(i + 1) && toks[i + 1].b <= 0x8f && cont(i + 2) && cont(i + 3)) len = 4;
      if (len) { i += len; continue; }
      toks[i].bad = true; i += 1;
    }
    const near = (j) => {
      const tk = toks[j];
      if (!tk) return "";
      return tk.b === null ? tk.t
        : tk.b < 0x80 ? String.fromCharCode(tk.b) : "";
    };
    let out = "";
    for (let i = 0; i < toks.length;) {
      if (!toks[i].bad) { out += toks[i].t; i += 1; continue; }
      let j = i;
      while (j < toks.length && toks[j].bad) j += 1;
      out += /[A-Za-z0-9]/.test(near(i - 1)) &&
        /[A-Za-z0-9]/.test(near(j)) ? "-" : "";
      i = j;
    }
    invalidUtf8 = out;
  }
  if (invalidUtf8 !== overlong) {
    const probeSeg = invalidUtf8.replace(/%(?:2f|5c)/gi, "/")
      .replace(/%([0-9a-f]{2})/gi, (m, h) =>
        String.fromCharCode(parseInt(h, 16))).toLowerCase()
      .split("/").filter(Boolean);
    const rawSeg = url.pathname.split("/").filter(Boolean);
    if (probeSeg.includes("press") || probeSeg[0] === "api" ||
        rawSeg.includes("press") || rawSeg[0] === "api")
      invalidUtf8 = overlong;
  }
  // diacritic-fold-2026-12-21: Latin letters with diacritics on
  // path segments -- Latin-1 (/\u00e0bout/, /\u00c1BOUT/, /vi/\u00e0bout/,
  // /g\u00e9t-involved/, /l\u00f3gin/, /f\u00e9ed.xml, /acad\u00e9my/catalog/,
  // /caf\u00e9/, /r\u00e9sum\u00e9/, /fa\u00e7ade/, /na\u00efve/, /se\u00f1or/, /\u00fcber/,
  // /s\u00eftemap.xml, /where-w\u00e9-work/, /privacy-p\u00f6licy/), ligatures
  // and stroked letters (/\u0153uvre/, /stra\u00dfe/, /\u00feing/, /\u0127ome/,
  // /\u0142\u00f3d\u017a/) and Vietnamese precomposed letters (/\u0111\u1ed3ng/, /v\u1ec1/,
  // /ti\u1ebfng-vi\u1ec7t/) -- all answered 404 live, and spellings carrying
  // another trigger moved one step only to the still-404 accented
  // spelling (/vi-vn/\u00e0bout/ -> /vi/\u00e0bout/, /\u00e0bout.html -> /\u00e0bout/,
  // /f\u00e9ed.xml -> /f\u00e9ed/, /r\u00e9adme.md -> /r\u00e9adme/). No sitemap URL
  // contains non-ASCII or % (4,625 loc, 0/0), so fold each Latin
  // letter (U+00C0-024F, U+1E00-1EF9) to its ASCII base -- NFD
  // decomposition minus combining marks, plus the letters NFD
  // cannot split (ae/oe ligatures, eth, thorn, sharp s, stroked
  // d/h/l/t/o, dotless i, eng, long s, florin, ij/dz) -- and let
  // the existing slash/case/locale/html/alias/query/junk/punct
  // steps finish in the same single redirect. Non-Latin scripts
  // (Greek, Cyrillic, CJK) stay byte-identical. A spelling that
  // would clean into press/ or api/, already sits under them, or
  // carries a segment starting with "_" stays untouched.
  // Sensitive root variants keep their rule-102 answers via the
  // sensitive key below (/r\u00e9adme.md -> /, /packag\u00e9.json ->
  // /package.json).
  let diacritic = invalidUtf8;
  if (/%(?:c[2-9a-f]|d[0-9a-f])%[89ab][0-9a-f]|%e[0-9a-f]%[89ab][0-9a-f]%[89ab][0-9a-f]/i
      .test(invalidUtf8)) {
    const SPECIAL = { 0xc6: "ae", 0xe6: "ae", 0xd0: "d", 0xf0: "d",
      0xd8: "o", 0xf8: "o", 0xde: "th", 0xfe: "th", 0xdf: "ss",
      0x110: "d", 0x111: "d", 0x126: "h", 0x127: "h", 0x131: "i",
      0x132: "ij", 0x133: "ij", 0x138: "k", 0x13f: "l", 0x140: "l",
      0x141: "l", 0x142: "l", 0x149: "n", 0x14a: "n", 0x14b: "n",
      0x152: "oe", 0x153: "oe", 0x166: "t", 0x167: "t", 0x17f: "s",
      0x192: "f", 0x1e2: "ae", 0x1e3: "ae", 0x1e4: "g", 0x1e5: "g",
      0x1f1: "dz", 0x1f2: "dz", 0x1f3: "dz", 0x1fc: "ae",
      0x1fd: "ae", 0x1fe: "o", 0x1ff: "o", 0x1e9e: "ss" };
    diacritic = invalidUtf8.replace(
      /%(?:c[2-9a-f]|d[0-9a-f])%[89ab][0-9a-f]|%e[0-9a-f]%[89ab][0-9a-f]%[89ab][0-9a-f]/gi,
      (m) => {
        let ch;
        try { ch = decodeURIComponent(m); } catch { return m; }
        const cp = ch.codePointAt(0);
        if (!((cp >= 0xc0 && cp <= 0x24f) ||
              (cp >= 0x1e00 && cp <= 0x1ef9))) return m;
        if (SPECIAL[cp]) return SPECIAL[cp];
        const base = ch.normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "").toLowerCase();
        return /^[a-z]+$/.test(base) ? base : m;
      });
  }
  if (diacritic !== invalidUtf8) {
    const probeSeg = diacritic.replace(/%(?:2f|5c)/gi, "/")
      .replace(/%([0-9a-f]{2})/gi, (m, h) =>
        String.fromCharCode(parseInt(h, 16))).toLowerCase()
      .split("/").filter(Boolean);
    const rawSeg = url.pathname.split("/").filter(Boolean);
    if (probeSeg.includes("press") || probeSeg[0] === "api" ||
        rawSeg.includes("press") || rawSeg[0] === "api" ||
        probeSeg.some((x) => x.startsWith("_")) ||
        rawSeg.some((x) => x.startsWith("_")))
      diacritic = invalidUtf8;
  }
  // homoglyph-fold-2026-12-21: lookalike non-Latin letters and
  // compatibility forms on path segments -- Cyrillic
  // (/\u0430bout/, /\u0410BOUT/, /ab\u043eut/, /g\u0435t-involved/, /l\u043egin/,
  // /\u0441atalog/, /vi/\u0430bout/, /s\u0456temap.xml, /\u0445ml/, /\u0443ou/,
  // /\u0440rivacy/, /\u0441ontact/, /\u0435vidence/), Greek (/\u03b1bout/,
  // /ab\u03bfut/, /g\u03b5t-involved/, /\u03baatalog/) and compatibility
  // forms (mathematical bold, circled letters, superscript
  // letters, fi ligature, roman numerals) -- all answered 404
  // live, and spellings carrying another trigger moved one step
  // only to the still-404 lookalike spelling (/\u0430bout.html ->
  // /\u0430bout/, /f\u0435\u0435d.xml -> /f\u0435\u0435d/, /r\u0435adme.md ->
  // /r\u0435adme/, /p\u0430ckage.json -> /p\u0430ckage/). No sitemap URL
  // contains non-ASCII or % (4,625 loc, 0/0), so fold each
  // Cyrillic/Greek/Armenian lookalike to the Latin letter it
  // mimics and each compatibility character whose NFKC form is
  // plain ASCII letters/digits to that form, then let the
  // existing slash/case/locale/html/alias/query/junk/punct
  // steps finish in the same single redirect. Other scripts
  // (CJK, Arabic, Hebrew) stay byte-identical. A spelling that
  // would clean into press/ or api/, already sits under them, or
  // carries a segment starting with "_" stays untouched.
  // Sensitive root variants keep their rule-102 answers via the
  // sensitive key below (/r\u0435adme.md -> /, /p\u0430ckage.json ->
  // /package.json).
  let homoglyph = diacritic;
  if (/%(?:c[2-9a-f]|d[0-9a-f])%[89ab][0-9a-f]|%e[0-9a-f]%[89ab][0-9a-f]%[89ab][0-9a-f]|%f[0-4]%[89ab][0-9a-f]%[89ab][0-9a-f]%[89ab][0-9a-f]/i
      .test(diacritic)) {
    const LOOK = { 0x410: "a", 0x412: "b", 0x415: "e", 0x41a: "k",
      0x41c: "m", 0x41d: "h", 0x41e: "o", 0x420: "p", 0x421: "c",
      0x422: "t", 0x425: "x", 0x406: "i", 0x408: "j", 0x405: "s",
      0x430: "a", 0x432: "b", 0x435: "e", 0x43a: "k", 0x43c: "m",
      0x43d: "h", 0x43e: "o", 0x440: "p", 0x441: "c", 0x442: "t",
      0x443: "y", 0x445: "x", 0x456: "i", 0x458: "j", 0x455: "s",
      0x4bb: "h", 0x501: "d",
      0x391: "a", 0x392: "b", 0x395: "e", 0x396: "z", 0x397: "h",
      0x399: "i", 0x39a: "k", 0x39c: "m", 0x39d: "n", 0x39f: "o",
      0x3a1: "p", 0x3a4: "t", 0x3a5: "y", 0x3a7: "x",
      0x3b1: "a", 0x3b5: "e", 0x3b9: "i", 0x3ba: "k", 0x3bc: "u",
      0x3bd: "v", 0x3bf: "o", 0x3c0: "n", 0x3c1: "p", 0x3c4: "t",
      0x3c5: "u", 0x3c7: "x", 0x3c9: "w",
      0x545: "o", 0x578: "n", 0x57d: "u", 0x570: "h" };
    homoglyph = diacritic.replace(
      /%(?:c[2-9a-f]|d[0-9a-f])%[89ab][0-9a-f]|%e[0-9a-f]%[89ab][0-9a-f]%[89ab][0-9a-f]|%f[0-4]%[89ab][0-9a-f]%[89ab][0-9a-f]%[89ab][0-9a-f]/gi,
      (m) => {
        let ch;
        try { ch = decodeURIComponent(m); } catch { return m; }
        const cp = ch.codePointAt(0);
        if (LOOK[cp]) return LOOK[cp];
        if (cp < 0x80) return m;
        const compat = ch.normalize("NFKC").toLowerCase();
        return compat !== ch && /^[a-z0-9]+$/.test(compat)
          ? compat : m;
      });
  }
  if (homoglyph !== diacritic) {
    const probeSeg = homoglyph.replace(/%(?:2f|5c)/gi, "/")
      .replace(/%([0-9a-f]{2})/gi, (m, h) =>
        String.fromCharCode(parseInt(h, 16))).toLowerCase()
      .split("/").filter(Boolean);
    const rawSeg = url.pathname.split("/").filter(Boolean);
    if (probeSeg.includes("press") || probeSeg[0] === "api" ||
        rawSeg.includes("press") || rawSeg[0] === "api" ||
        probeSeg.some((x) => x.startsWith("_")) ||
        rawSeg.some((x) => x.startsWith("_")))
      homoglyph = diacritic;
  }
  const decoded = homoglyph.replace(/%([0-9a-fA-F]{2})/g, (m, h) => {
    const c = String.fromCharCode(parseInt(h, 16));
    return /[A-Za-z0-9\-._~\/\\]/.test(c) ? c : m;
  }).replace(/\\/g, "/");
  const collapsed0 = decoded.replace(/\/{2,}/g, "/");
  const collapsed = homoglyph === url.pathname ? collapsed0 :
    "/" + collapsed0.split("/").reduce((acc, s) => {
      if (s === "..") acc.pop();
      else if (s && s !== ".") acc.push(s);
      return acc;
    }, []).join("/") +
    (collapsed0.endsWith("/") && collapsed0 !== "/" ? "/" : "");
  const lowered = collapsed.toLowerCase();
  const m = context.request.method;
  const status = (m === "GET" || m === "HEAD") ? 301 : 308;
  const unicodeKey = unicodeRedirect(lowered) || lowered;
  const junkedKey = junkRedirect(unicodeKey) || unicodeKey;
  const sensitiveKey = (punctRedirect(junkedKey) || junkedKey).replace(/[./]+$/, "");
  if (Object.hasOwn(SENSITIVE, sensitiveKey)) {
    if (sensitiveKey === "/readme.md" || sensitiveKey === "/.gitignore") {
      // root-file-404-2026-12-24: exact spelling and every
      // canonicalised variant alike get a real 404, never
      // the static file and never a 301 to the homepage.
      return sensitiveNotFound(context, url);
    } else if (url.pathname === SENSITIVE[sensitiveKey] && !hasDotSegment && !hasBackslash && !hasEncodedDotSegment) {
      // exact rule-102 spelling: fall through untouched
    } else {
      url.pathname = SENSITIVE[sensitiveKey];
      return secureRedirect(url, status);
    }
  } else {
    const canonical = collapsed.includes("%") ? collapsed : lowered;
    if (canonical !== url.pathname || hasDotSegment || hasBackslash || hasEncodedDotSegment) {
      url.pathname = canonical;
      const unicode = unicodeRedirect(url.pathname);
      if (unicode) url.pathname = unicode;
      const junk = junkRedirect(url.pathname);
      if (junk) url.pathname = junk;
      const punct = punctRedirect(url.pathname);
      if (punct) url.pathname = punct;
      const dotted = dotSuffixRedirect(url.pathname);
      if (dotted) url.pathname = dotted;
      const locale = localeRedirect(url.pathname);
      if (locale) url.pathname = locale;
      const dupLang = dupLangRedirect(url.pathname);
      if (dupLang) url.pathname = dupLang;
      const underscored = underscoreRedirect(url.pathname);
      if (underscored) url.pathname = underscored;
      const hyphened = hyphenRedirect(url.pathname);
      if (hyphened) url.pathname = hyphened;
      const fileSlash = fileSlashRedirect(url.pathname);
      if (fileSlash) url.pathname = fileSlash;
      const html = htmlRedirect(url.pathname);
      if (html) url.pathname = html;
      const underscored2 = underscoreRedirect(url.pathname);
      if (underscored2) url.pathname = underscored2;
      const hyphened2 = hyphenRedirect(url.pathname);
      if (hyphened2) url.pathname = hyphened2;
      const indexed = indexRedirect(url.pathname);
      if (indexed) url.pathname = indexed;
      stripLegacyQuery(url);
      const amped = ampRedirect(url.pathname);
      if (amped) url.pathname = amped;
      const chained = chainAlias(url);
      if (chained) url.pathname = chained;
      const lastSeg = url.pathname.split("/").filter(Boolean).pop() || "";
      if (!url.pathname.endsWith("/") && !lastSeg.includes(".") &&
          lastSeg !== "404" && lastSeg !== "offline" &&
          url.pathname !== "/api" && !url.pathname.startsWith("/api/"))
        url.pathname += "/";
      return secureRedirect(url, status);
    }
  }
  let target = url.pathname;
  const unicode = unicodeRedirect(target);
  if (unicode) target = unicode;
  const junk = junkRedirect(target);
  if (junk) target = junk;
  const punct = punctRedirect(target);
  if (punct) target = punct;
  const dotted = dotSuffixRedirect(target);
  if (dotted) target = dotted;
  const locale = localeRedirect(target);
  if (locale) target = locale;
  const dupLang = dupLangRedirect(target);
  if (dupLang) target = dupLang;
  const underscored = underscoreRedirect(target);
  if (underscored) target = underscored;
  const hyphened = hyphenRedirect(target);
  if (hyphened) target = hyphened;
  const fileSlash = fileSlashRedirect(target);
  if (fileSlash) target = fileSlash;
  const html = htmlRedirect(target);
  if (html) target = html;
  const underscored2 = underscoreRedirect(target);
  if (underscored2) target = underscored2;
  const hyphened2 = hyphenRedirect(target);
  if (hyphened2) target = hyphened2;
  const indexed = indexRedirect(target);
  if (indexed) target = indexed;
  const amped = ampRedirect(target);
  if (amped) target = amped;
  if (target !== url.pathname) {
    stripLegacyQuery(url);
    url.pathname = target;
    stripLegacyQuery(url);
    const chained = chainAlias(url);
    if (chained) url.pathname = chained;
    return secureRedirect(url, status);
  }
  const alias = aliasRedirect(url);
  if (alias) {
    stripLegacyQuery(url);
    url.pathname = alias;
    return secureRedirect(url, 301);
  }
  if (stripLegacyQuery(url)) {
    const chained = chainAlias(url);
    if (chained) url.pathname = chained;
    const lastSeg = url.pathname.split("/").filter(Boolean).pop() || "";
    if (!url.pathname.endsWith("/") && !lastSeg.includes(".") &&
        lastSeg !== "404" && lastSeg !== "offline")
      url.pathname += "/";
    return secureRedirect(url, status);
  }
  // api-routing-2026-12-20: the Allow map missed the four
  // pathway/track endpoints, so a wrong method on those real
  // endpoints answered 404 JSON instead of 405 Allow: POST; and
  // unknown /api/* paths answered HTML 404 to GET/HEAD while every
  // other method got JSON 404 (/api itself: HTML 404 / bare 405).
  // One endpoint map for both checks, unknown API paths are JSON
  // 404 for every method, known endpoints pass through untouched.
  const API_ALLOW = {
    "/api/account": "POST", "/api/contact": "POST",
    "/api/academy/events": "POST", "/api/exam/start": "POST",
    "/api/exam/submit": "POST",
    "/api/academy/pathway/start": "POST",
    "/api/academy/pathway/submit": "POST",
    "/api/academy/track/start": "POST",
    "/api/academy/track/submit": "POST",
    "/api/verify": "GET, HEAD", "/api/academy/badge": "GET, HEAD",
    "/api/academy/apply": "GET, HEAD, POST",
    "/api/academy/cohort": "GET, HEAD, POST",
    "/api/academy/portfolio": "GET, HEAD, POST",
    "/api/academy/portfolio-review": "GET, HEAD, POST",
    "/api/academy/referral": "GET, HEAD, POST",
    "/api/network/affiliate": "GET, HEAD, POST",
  };
  const apiPath = url.pathname.replace(/\/+$/, "") || "/";
  if ((apiPath === "/api" || apiPath.startsWith("/api/")) &&
      !(apiPath in API_ALLOW)) {
    return new Response(
      JSON.stringify({ ok: false, error: "not_found" }),
      { status: 404,
        headers: { "content-type": "application/json; charset=utf-8",
                   "cache-control": "no-store",
                   "x-robots-tag": "noindex",
                   ...SECURE_HEADERS } });
  }
  // public-cors-2026-12-22: preflight for the two public
  // read-only certificate lookups. Only a real CORS preflight
  // (Origin + Access-Control-Request-Method GET/HEAD) is
  // answered here; plain OPTIONS falls through to the existing
  // 405 Allow below.
  if ((apiPath === "/api/verify" ||
       apiPath === "/api/academy/badge") &&
      context.request.method === "OPTIONS" &&
      context.request.headers.get("origin") &&
      ["GET", "HEAD"].includes(
        context.request.headers.get(
          "access-control-request-method") || "")) {
    // preflight-allow-range-2026-12-22: no Allow-Headers
    // meant a non-simple Range fetch was blocked at
    // preflight on all 49 public-CORS URLs.
    return new Response(null, { status: 204, headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET, HEAD",
      "access-control-allow-headers": "Range",
      "access-control-max-age": "86400",
      "allow": "GET, HEAD",
      "cache-control": "no-store",
      "vary": "Origin, Access-Control-Request-Method, " +
        "Access-Control-Request-Headers",
      ...SECURE_HEADERS } });
  }
  // public-machine-cors-2026-12-22: public machine
     // declarations/documents (47 URLs: 11 root/.well-known
     // files + 36 feeds) carried no CORS and CORP same-origin,
     // preflight 405, although they exist for third-party
     // machines; search-index/sw.js/manifest/OpenSearch/
     // speculation/browserconfig stay excluded (full text,
     // code, or browser same-origin config).
     const PUBLIC_MACHINE_CORS =
       /^\/(?:robots\.txt|sitemap\.xml|llms\.txt|humans\.txt|ads\.txt|app-ads\.txt|openapi\.json|\.well-known\/(?:security\.txt|tdmrep\.json|gpc\.json|api-catalog))$|^\/(?:(?:vi|zh|ar|ur|fr|es|pt|ru|hi|bn|id)\/)?(?:feed\.xml|atom\.xml|feed\.json)$/;
     if (PUBLIC_MACHINE_CORS.test(url.pathname) &&
         context.request.method === "OPTIONS" &&
         context.request.headers.get("origin") &&
         ["GET", "HEAD"].includes(
           context.request.headers.get(
             "access-control-request-method") || "")) {
       // preflight-allow-range-2026-12-22 (continued):
       // same Allow-Headers + Vary completion on the
       // 47 machine files/feeds.
       return new Response(null, { status: 204, headers: {
         "access-control-allow-origin": "*",
         "access-control-allow-methods": "GET, HEAD",
         "access-control-allow-headers": "Range",
         "access-control-max-age": "86400",
         "allow": "GET, HEAD",
         "cache-control": "no-store",
         "vary": "Origin, Access-Control-Request-Method, " +
           "Access-Control-Request-Headers",
         ...SECURE_HEADERS } });
     }
     let res = await context.next();
  // api-response-headers-2026-12-21: Pages _headers does not apply
  // to Functions responses, so every real API answer (17 endpoints,
  // JSON and the contact 303) went out without the security headers
  // the rest of the site carries -- only the middleware-made 404/405
  // and redirects had them. Wrap known-endpoint responses once here:
  // HSTS/nosniff/referrer from SECURE_HEADERS, frame/CORP/CSP denial
  // for a JSON surface, charset on bare application/json, and
  // no-store where the handler set no Cache-Control. Handler headers
  // (Set-Cookie, Location, Allow) pass through untouched.
  if (apiPath in API_ALLOW) {
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(SECURE_HEADERS)) headers.set(k, v);
    headers.set("x-frame-options", "DENY");
    headers.set("cross-origin-resource-policy", "same-origin");
    // public-cors-2026-12-22: verify/badge are public read-only
    // lookups with no credentials and no score; let any site
    // fetch them cross-origin so employers/partners can embed
    // certificate verification. No other endpoint gets CORS.
    if (apiPath === "/api/verify" ||
        apiPath === "/api/academy/badge") {
      headers.set("access-control-allow-origin", "*");
      headers.set("cross-origin-resource-policy", "cross-origin");
      // cors-readable-headers-2026-12-22: ACAO alone left the
      // non-safelisted ETag/X-Robots-Tag unreadable to
      // cross-origin browser JS and Resource Timing opaque
      // (0/49 across the whole public-CORS family).
      headers.set("access-control-expose-headers",
        "ETag, X-Robots-Tag");
      headers.set("timing-allow-origin", "*");
    }
    headers.set("content-security-policy",
      "default-src 'none'; frame-ancestors 'none'; sandbox");
    if ((headers.get("content-type") || "") === "application/json")
      headers.set("content-type", "application/json; charset=utf-8");
    if (!headers.has("cache-control"))
      headers.set("cache-control", "no-store");
    res = new Response(res.body, { status: res.status,
      statusText: res.statusText, headers });
  }
  // allow-405-2026-12-20: every 405 live lacked the Allow header
  // RFC 9110 requires (13 API endpoints + static pages, OPTIONS/PUT).
  // Method map mirrors the onRequestGet/onRequestPost exports in
  // functions/api/**; HEAD mirrors GET via onRequestHead in each
  // GET-capable endpoint (api-head-mirror-2026-12-22), so Allow
  // lists it there.
  // Unknown /api/* paths answered
  // 405 to non-GET methods but 404 to GET: normalise to 404 JSON.
  if (res.status === 405 && !res.headers.has("allow")) {
    const path = url.pathname.replace(/\/+$/, "") || "/";
    if (path.startsWith("/api/") && !(path in API_ALLOW)) {
      return new Response(
        JSON.stringify({ ok: false, error: "not_found" }),
        { status: 404,
          headers: { "content-type": "application/json; charset=utf-8",
                     "cache-control": "no-store",
                     "x-robots-tag": "noindex",
                     ...SECURE_HEADERS } });
    }
    const headers = new Headers(res.headers);
    headers.set("allow", API_ALLOW[path] || "GET, HEAD");
    // 405-cors-2026-12-22: the 47 public machine files/feeds
    // answered this 405 without the CORS headers their
    // 200/206/304 answers carry (ACAO missing 47/47, CORP
    // same-origin, no Vary), because this return bypasses
    // the GET/HEAD public-CORS block below; a cross-origin
    // caller could not even read the refusal. Mirror that
    // block here for exactly the same family.
    if (PUBLIC_MACHINE_CORS.test(url.pathname)) {
      headers.set("access-control-allow-origin", "*");
      headers.set("cross-origin-resource-policy",
        "cross-origin");
      headers.set("access-control-expose-headers",
        "ETag, X-Robots-Tag, Content-Range, Accept-Ranges");
      headers.set("timing-allow-origin", "*");
      headers.set("accept-ranges", "bytes");
      const vary405 = headers.get("vary");
      if (!/(^|,)\s*accept-encoding\s*(,|$)/i
            .test(vary405 || ""))
        headers.set("vary", vary405
          ? vary405 + ", Accept-Encoding"
          : "Accept-Encoding");
    }
    return new Response(res.body, { status: res.status,
      statusText: res.statusText, headers });
  }
  // public-machine-cors-2026-12-22 (continued): same family
     // on the actual GET/HEAD 200 -- ACAO * and CORP
     // cross-origin so other sites/tools can fetch them.
     if ((context.request.method === "GET" ||
          context.request.method === "HEAD") &&
         (res.status === 200 || res.status === 206 ||
          // 416-accept-ranges-2026-12-22: Pages answers an
          // unsatisfiable Range on /robots.txt itself, so it
          // arrives here already 416 and missed the
          // Accept-Ranges every other machine file/feed 416
          // carries (46/47 had it, robots.txt alone did not).
          res.status === 416 ||
          // machine-304-headers-2026-12-22: Pages' own 304
          // for the 11 root machine files bypassed this
          // block, so revalidation answered without ETag,
          // CORS or any header the 200 carries.
          res.status === 304) &&
         PUBLIC_MACHINE_CORS.test(url.pathname)) {
       const corsHeaders = new Headers(res.headers);
       corsHeaders.set("access-control-allow-origin", "*");
       corsHeaders.set("cross-origin-resource-policy",
         "cross-origin");
       // cors-readable-headers-2026-12-22 (continued): same
       // readable-header completion on the 47 machine files.
       corsHeaders.set("access-control-expose-headers",
         "ETag, X-Robots-Tag, Content-Range, Accept-Ranges");
       corsHeaders.set("timing-allow-origin", "*");
       // machine-range-2026-12-22 (continued): declare the
       // range support the blocks below now serve.
       corsHeaders.set("accept-ranges", "bytes");
       if (res.status === 304) {
         // machine-304-headers-2026-12-22 (continued):
         // mirror the 200 negotiation/language headers and
         // echo a single entity-tag validator back as the
         // ETag RFC 9110 requires on a 304.
         const vary304 = corsHeaders.get("vary");
         if (!/(^|,)\s*accept-encoding\s*(,|$)/i
               .test(vary304 || ""))
           corsHeaders.set("vary", vary304
             ? vary304 + ", Accept-Encoding"
             : "Accept-Encoding");
         if (/^\/(llms\.txt|humans\.txt|openapi\.json|ads\.txt|app-ads\.txt|robots\.txt|\.well-known\/security\.txt)$/
               .test(url.pathname))
           corsHeaders.set("content-language", "en");
         const inm304 = (context.request.headers
           .get("if-none-match") || "").trim();
         if (!corsHeaders.has("etag") &&
             /^(W\/)?"[^"]+"$/.test(inm304))
           corsHeaders.set("etag", inm304);
       }
       res = new Response(res.body, { status: res.status,
         statusText: res.statusText, headers: corsHeaders });
     }
     // vary-accept-encoding-2026-12-22: Atom, JSON Feed and
     // OpenSearch in all 12 languages plus robots.txt and
     // speculation-rules.json (38 URLs) are served brotli-
     // compressed with no Vary header, although HTML/RSS/
     // manifest/sitemap carry Vary: Accept-Encoding for the
     // same negotiation -- a shared cache keying only on the
     // URL could hand brotli bytes to an identity client.
     // Declare it at the origin for exactly the missing
     // family; the feed block below copies res.headers, so
     // its 200/304 answers inherit the header.
     if ((context.request.method === "GET" ||
          context.request.method === "HEAD") &&
         res.status === 200 &&
         (/^\/(?:robots\.txt|speculation-rules\.json)$/.test(
            url.pathname) ||
          /^\/(?:(?:vi|zh|ar|ur|fr|es|pt|ru|hi|bn|id)\/)?(?:atom\.xml|feed\.json|opensearch\.xml)$/
            .test(url.pathname)) &&
         !/(^|,)\s*accept-encoding\s*(,|$)/i.test(
           res.headers.get("vary") || "")) {
       const varyHeaders = new Headers(res.headers);
       const varyExisting = varyHeaders.get("vary");
       varyHeaders.set("vary", varyExisting
         ? varyExisting + ", Accept-Encoding"
         : "Accept-Encoding");
       res = new Response(res.body, { status: res.status,
         statusText: res.statusText, headers: varyHeaders });
     }
     // vary-head-parity-2026-12-22: HEAD answers for every
     // compressible type (HTML all languages, RSS, sitemap,
     // llms/humans/ads/security txt, manifest, CSS/JS,
     // browserconfig, tdmrep/gpc, localised 404) carried
     // Content-Encoding: br with no Vary, although GET carries
     // the edge vary: accept-encoding and the atom/feed.json/
     // opensearch block above declares it at the origin on both
     // methods (25/31 sampled HEAD URLs missing). HEAD must
     // mirror GET headers; declare the negotiation at the
     // origin for the whole compressible family outside press/,
     // extending any existing Vary, never overwriting it.
     if ((context.request.method === "GET" ||
          context.request.method === "HEAD") &&
         (res.status === 200 || res.status === 404) &&
         !/^\/(?:(?:vi|zh|ar|ur|fr|es|pt|ru|hi|bn|id)\/)?press(?:\/|$)/
           .test(url.pathname) &&
         /^(?:text\/|image\/svg\+xml|application\/(?:xml|json|javascript|[\w.+-]+\+(?:xml|json)))/i
           .test(res.headers.get("content-type") || "") &&
         !/(^|,)\s*accept-encoding\s*(,|$)/i.test(
           res.headers.get("vary") || "")) {
       const varyHeadHeaders = new Headers(res.headers);
       const varyHeadExisting = varyHeadHeaders.get("vary");
       varyHeadHeaders.set("vary", varyHeadExisting
         ? varyHeadExisting + ", Accept-Encoding"
         : "Accept-Encoding");
       res = new Response(res.body, { status: res.status,
         statusText: res.statusText, headers: varyHeadHeaders });
     }
     // content-language-2026-12-22: HTML responses carried no
  // Content-Language header live (GET/HEAD, 200/localised 404,
  // all 12 languages) although <html lang> declares the language
  // correctly, so header-only clients saw no language at all.
  // Set it once from the language prefix (root = en, zh -> zh-CN,
  // pt -> pt-BR: exactly the html lang values) before the GET
  // body block below, whose 200/304/404 returns copy res.headers
  // and inherit it; HEAD passes through with the same header.
  if ((context.request.method === "GET" ||
       context.request.method === "HEAD") &&
      ((res.status === 200 || res.status === 404) &&
       (res.headers.get("content-type") || "").includes("text/html") ||
       // content-language-machine-2026-12-22: the per-language
       // machine resources (feeds, OpenSearch, manifest x12)
       // carried no Content-Language although the HTML of the
       // same language does; same prefix rule applies.
       (res.status === 200 &&
        /\/(feed\.xml|atom\.xml|feed\.json|opensearch\.xml|site\.webmanifest)$/
          .test(url.pathname)) ||
       // content-language-root-machine-2026-12-22: the root
       // English machine documents (llms.txt, humans.txt,
       // openapi.json) still carried no Content-Language;
       // language-neutral files stay excluded.
       (res.status === 200 &&
        /^\/(llms\.txt|humans\.txt|openapi\.json)$/
          .test(url.pathname)) ||
       // content-language-english-docs-2026-12-22: ads.txt,
       // app-ads.txt and .well-known/security.txt are English
       // prose machine documents still without Content-Language;
       // language-neutral files stay excluded.
       (res.status === 200 &&
        /^\/(ads\.txt|app-ads\.txt|\.well-known\/security\.txt)$/
          .test(url.pathname)) ||
       // robots-content-language-2026-12-22: robots.txt is
       // English prose too and was the last English machine
       // document without Content-Language; sitemap/tdmrep/gpc/
       // api-catalog/browserconfig stay excluded as neutral.
       (res.status === 200 &&
        url.pathname === "/robots.txt"))) {
    const clSeg = url.pathname.split("/").filter(Boolean);
    const clLang = clSeg.length && ALIAS_LANGS.includes(clSeg[0])
      ? ({ zh: "zh-CN", pt: "pt-BR" }[clSeg[0]] || clSeg[0]) : "en";
    const clHeaders = new Headers(res.headers);
    clHeaders.set("content-language", clLang);
    res = new Response(res.body, { status: res.status,
      statusText: res.statusText, headers: clHeaders });
  }
  // link-header-discovery-2026-12-22: HTML responses carried
  // no Link header live although every head declares the
  // per-language RSS/Atom/JSON feeds, so header-only clients
  // could not discover the feeds or the sitemap. Append one
  // Link header mirroring the head exactly (sitemap + the
  // three alternate feeds of this page language) on HTML 200
  // GET/HEAD, before the GET body block whose 304 return copies
  // res.headers and inherits it. An existing Link header is
  // extended, never overwritten.
  if ((context.request.method === "GET" ||
       context.request.method === "HEAD") &&
      res.status === 200 &&
      (res.headers.get("content-type") || "").includes("text/html") &&
      !(res.headers.get("link") || "").includes('rel="sitemap"')) {
    const lhSeg = url.pathname.split("/").filter(Boolean);
    const lhPrefix = lhSeg.length && ALIAS_LANGS.includes(lhSeg[0])
      ? "/" + lhSeg[0] : "";
    const lhValue =
      '</sitemap.xml>; rel="sitemap", ' +
      "<" + lhPrefix + '/feed.xml>; rel="alternate"; ' +
      'type="application/rss+xml", ' +
      "<" + lhPrefix + '/atom.xml>; rel="alternate"; ' +
      'type="application/atom+xml", ' +
      "<" + lhPrefix + '/feed.json>; rel="alternate"; ' +
      'type="application/feed+json", ' +
      // api-catalog-link-2026-12-22: RFC 9727 discovery --
      // the catalogue is root-only, same target every language.
      '</.well-known/api-catalog>; rel="api-catalog"; ' +
      'type="application/linkset+json", ' +
      // openapi-service-desc-link-2026-12-22: RFC 8631 --
      // OpenAPI description of the public verification APIs,
      // root-only, same target every language.
      '</openapi.json>; rel="service-desc"; ' +
      'type="application/vnd.oai.openapi+json", ' +
      // service-doc-link-2026-12-22: RFC 8631 human docs for
      // the same APIs, per-language verify page.
      "<" + lhPrefix + '/verify/>; rel="service-doc"; ' +
      'type="text/html"';
    const lhHeaders = new Headers(res.headers);
    const lhExisting = lhHeaders.get("link");
    lhHeaders.set("link",
      lhExisting ? lhExisting + ", " + lhValue : lhValue);
    res = new Response(res.body, { status: res.status,
      statusText: res.statusText, headers: lhHeaders });
  }
  // if-match-412-2026-12-22: If-Match was ignored
  // site-wide (19/19 sampled 200 URLs answered 200 to a
  // non-matching validator; localised 404s answered 404 to
  // If-Match: *) although RFC 9110 requires 412 when the
  // precondition is false, strong comparison. Evaluate it
  // before If-None-Match below; feed and HTML GET defer to
  // their computed-validator blocks (ifMatchDeferred also
  // suppresses the inm-star 304 so precedence holds).
  // HTML HEAD carries no validator at this layer and stays
  // a named exception; press/ and dynamic /api/ excluded.
  let ifMatchDeferred = false;
  const ifMatch = context.request.headers.get("if-match");
  if (ifMatch &&
      (context.request.method === "GET" ||
       context.request.method === "HEAD") &&
      !(apiPath === "/api" || apiPath.startsWith("/api/")) &&
      !url.pathname.split("/").includes("press")) {
    const ifMatchList = ifMatch.split(",")
      .map((v) => v.trim());
    const ifMatchFailed = () => {
      const h = new Headers(res.headers);
      h.delete("content-length");
      h.delete("content-encoding");
      h.set("content-type", "text/plain; charset=utf-8");
      h.set("cache-control", "no-store");
      return new Response(
        context.request.method === "HEAD"
          ? null : "Precondition Failed\n",
        { status: 412, statusText: "Precondition Failed",
          headers: h });
    };
    if (res.status === 404) return ifMatchFailed();
    if ((res.status === 200 || res.status === 206) &&
        !ifMatchList.includes("*")) {
      const isFeedPath =
        /\/(feed\.xml|atom\.xml|feed\.json)$/
          .test(url.pathname);
      const isHtmlPath = (res.headers.get("content-type")
        || "").includes("text/html");
      if (isFeedPath || isHtmlPath) {
        ifMatchDeferred = true;
      } else if (res.headers.get("etag")) {
        if (!ifMatchList.includes(res.headers.get("etag")))
          return ifMatchFailed();
      } else {
        ifMatchDeferred = true;
      }
    }
  }
  // inm-star-304-2026-12-22: If-None-Match: * on an
  // existing static representation answered 200 on 60/103
  // inventoried URLs (HTML HEAD, manifest/opensearch x12,
  // root machine files, speculation-rules, browserconfig)
  // although RFC 9110 requires 304 for GET/HEAD when the
  // selected representation exists. Answer once here,
  // before the GET body block; press/ and dynamic /api/
  // excluded, 404 untouched.
  // inm-list-304-2026-12-22: the list form was still
  // ignored here (36 URLs: 12 root machine files plus
  // manifest/opensearch x12 answered 200 to a list
  // containing their ETag, weak form included, GET and
  // HEAD) although RFC 9110 requires 304 on weak
  // comparison against any list member. Match the list
  // against the served ETag here; feed and HTML paths
  // keep list handling in their computed-validator
  // blocks below, star behaviour unchanged for all.
  const inmListHeader =
    context.request.headers.get("if-none-match");
  if ((context.request.method === "GET" ||
       context.request.method === "HEAD") &&
      res.status === 200 &&
      !(apiPath === "/api" || apiPath.startsWith("/api/")) &&
      !url.pathname.split("/").includes("press") &&
      !ifMatchDeferred && inmListHeader &&
      (() => {
        const list = inmListHeader.split(",")
          .map((v) => v.trim());
        // lfgHtmlEtag2127: HTML defers even "*" to the block below
        // so the 304 carries the computed weak ETag.
        if ((res.headers.get("content-type") || "")
              .includes("text/html")) return false;
        if (list.includes("*")) return true;
        const servedEtag = res.headers.get("etag");
        if (!servedEtag ||
            /\/(feed\.xml|atom\.xml|feed\.json)$/
              .test(url.pathname) ||
            (res.headers.get("content-type") || "")
              .includes("text/html")) return false;
        const bare = servedEtag.replace(/^W\//, "");
        return list.some(
          (v) => v.replace(/^W\//, "") === bare);
      })()) {
    const starHeaders = new Headers(res.headers);
    starHeaders.delete("content-length");
    starHeaders.delete("content-encoding");
    return new Response(null,
      { status: 304, statusText: "Not Modified",
        headers: starHeaders });
  }
  // util-header-2026-12-21 bridge + caret-svg-2026-12-21 (SVG chevrons, U+25BE outside font subsets): pages built before the source
  // fix carry the old util bar (email + Languages bunched left on
  // phones, no affordance). Inject one style block (CSP hash in
  // _headers) that puts email left with a mail icon and Languages
  // right with globe, current code and chevron. Native pages with
  // .u-lang markup is untouched; press/ pages share the same util
  // bar and caret, so they take the bridge too (press-caret-2026-12-21).
  // Remove this block once a full build from the fixed source is
  // live everywhere.
  if (((context.request.method === "GET" &&
        (res.status === 200 || res.status === 404)) ||
       (context.request.method === "HEAD" && res.status === 200)) &&
      (res.headers.get("content-type") || "").includes("text/html")) {
    // lfgHtmlEtag2127: HEAD mirrors GET -- fetch the asset body,
    // run the same transforms/validator, answer headers only.
    let origHtml;
    if (context.request.method === "HEAD") {
      const assetRes = context.env && context.env.ASSETS
        ? await context.env.ASSETS.fetch(
            new Request(url, { method: "GET" }))
        : null;
      if (!assetRes || assetRes.status !== 200) return res;
      origHtml = await assetRes.text();
    } else {
      origHtml = await res.text();
    }
    let html = origHtml;
    // head-rel-i18n-2026-12-21: pages built before the source fix
    // carry EN head rel hrefs (/privacy/, /terms/, /faq/) in every
    // language tree; localise the three exact head tags at the
    // edge (this block already reads the body for the util bridge,
    // so no extra invocation). Press excluded; EN unchanged;
    // no-op once rebuilt pages carry localised hrefs.
    const seg = url.pathname.split("/").filter(Boolean);
    if (seg.length && ALIAS_LANGS.includes(seg[0]) &&
        !seg.includes("press")) {
      const pfx = "/" + seg[0];
      html = html
        .replace('<link rel="privacy-policy" href="/privacy/">',
                 '<link rel="privacy-policy" href="' + pfx + '/privacy/">')
        .replace('<link rel="terms-of-service" href="/terms/">',
                 '<link rel="terms-of-service" href="' + pfx + '/terms/">')
        .replace('<link rel="help" href="/faq/">',
                 '<link rel="help" href="' + pfx + '/faq/">');
    }
    // og-share-clean-2026-12-22: pages built before the source
    // fix carry og:image .../og-image.png?v=shield-green-20261217;
    // Zalo's preview reader dropped the image (URL not ending in
    // .png / stale card cache). Rewrite to the clean new filename
    // at the edge (og/twitter/JSON-LD in one pass); press excluded;
    // no-op once rebuilt pages carry the clean URL.
    if (!seg.includes("press")) {
      html = html.split(
        "https://leadfreegeneration.org/assets/og-image.png?v=shield-green-20261217"
      ).join("https://leadfreegeneration.org/assets/og-share.png");
    }
    let finalHtml = html;
    if (res.status === 200 && html.includes('class="util"') &&
        !html.includes("u-lang")) {
      // util-header2-2026-12-21: mail left, note centre, languages
      // dropdown at header (bridge JS clones footer #languages links).
      const style = "<style>" + UTIL_HEADER_CSS + "</style>";
      const script = "<script>" + UTIL_HEADER_JS + "</script>";
      const out = html.replace("</head>", style + "</head>")
                      .replace("</body>", script + "</body>");
      if (out !== html) finalHtml = out;
    }
    const headers = new Headers(res.headers);
    headers.delete("content-length");
    headers.delete("content-encoding"); // lfgHtmlEtag2127 fix: body is decoded identity, stale upstream encoding strips ETag at edge
    if (res.status === 200) {
      // html-etag-304-2026-12-22 + lfgHtmlEtag2127 (26/12/2026):
      // this block returns a fresh Response, so Pages' ETag never
      // reaches the client; the strong validator computed here was
      // also stripped live by edge compression transforms, so HTML
      // carried no ETag at all (12/12 homes, GET identity/gzip/br
      // and HEAD). Serve a WEAK validator over the final bytes --
      // weak ETags survive content-encoding transforms (the CSS
      // weak ETag already does live). Matching If-None-Match
      // (exact, weak, list or *) answers 304 carrying the ETag;
      // If-Match uses strong comparison against the strong form of
      // the same hash. 404 stays without a validator.
      const digest = await crypto.subtle.digest(
        "SHA-256", new TextEncoder().encode(finalHtml));
      const etagStrong = '"' + [...new Uint8Array(digest)]
        .map((b) => b.toString(16).padStart(2, "0")).join("") + '"';
      const etag = 'W/"' + etagStrong.slice(1);
      headers.set("etag", etag);
      headers.set("x-content-etag", etag); // lfgHtmlEtag2127 fallback: edge strips HTML ETag live
      // if-match-412-2026-12-22 (HTML GET): deferred from
      // the generic block; strong comparison against the
      // computed validator, before If-None-Match.
      const htmlIfMatch =
        context.request.headers.get("if-match");
      if (htmlIfMatch &&
          !htmlIfMatch.split(",").map((v) => v.trim())
            .some((v) => v === "*" || v === etagStrong)) {
        const h = new Headers(headers);
        h.delete("content-encoding");
        h.set("content-type", "text/plain; charset=utf-8");
        h.set("cache-control", "no-store");
        return new Response("Precondition Failed\n",
          { status: 412,
            statusText: "Precondition Failed", headers: h });
      }
      const inm = context.request.headers.get("if-none-match");
      if (inm && inm.split(",").some((v) => {
            v = v.trim();
            return v === "*" ||
              v.replace(/^W\//, "") === etagStrong;
          })) {
        return new Response(null,
          { status: 304, statusText: "Not Modified", headers });
      }
    } else {
      headers.delete("etag");
    }
    if (context.request.method === "HEAD")
      headers.set("content-length",
        String(new TextEncoder().encode(finalHtml).length));
    return new Response(
      context.request.method === "HEAD" ? null : finalHtml,
      { status: res.status, statusText: res.statusText, headers });
  }
  // og-share-clean-2026-12-22 (feeds): RSS/Atom/JSON items carry
  // the same query-suffixed image URL (enclosure/media/banner);
  // rewrite in feed bodies too so every surface is clean live.
  if ((context.request.method === "GET" ||
       context.request.method === "HEAD") && res.status === 200 &&
      /\/(feed\.xml|atom\.xml|feed\.json)$/.test(url.pathname)) {
    // feed-head-etag-2026-12-22: HEAD bypassed this GET-only
    // block, so all 36 feeds answered HEAD with the Pages ETag
    // of the pre-rewrite body -- a different validator from
    // GET, no Content-Length, and If-None-Match carrying the
    // GET validator still answered 200. HEAD mirrors GET
    // headers (RFC 9110): fetch the asset body via ASSETS,
    // run the same rewrite and validator, answer headers only.
    let feedRaw;
    if (context.request.method === "HEAD") {
      const assetRes = context.env && context.env.ASSETS
        ? await context.env.ASSETS.fetch(
            new Request(url, { method: "GET" }))
        : null;
      if (!assetRes || assetRes.status !== 200) return res;
      feedRaw = await assetRes.text();
    } else {
      feedRaw = await res.text();
    }
    const feedText = feedRaw.split(
      "https://leadfreegeneration.org/assets/og-image.png?v=shield-green-20261217"
    ).join("https://leadfreegeneration.org/assets/og-share.png");
    // feed-etag-304-2026-12-22: feeds are must-revalidate but
    // this block deleted the Pages ETag, so every poll
    // re-downloaded the full feed (36/36, no validator at all).
    // Strong validator over the final bytes actually served;
    // matching If-None-Match (exact, weak, list or *) is 304.
    const feedBytes = new TextEncoder().encode(feedText);
    const feedDigest = await crypto.subtle.digest(
      "SHA-256", feedBytes);
    const feedEtag = '"' + [...new Uint8Array(feedDigest)]
      .map((b) => b.toString(16).padStart(2, "0")).join("") + '"';
    const feedHeaders = new Headers(res.headers);
    if (context.request.method === "HEAD")
      feedHeaders.set("content-length", String(feedBytes.length));
    else
      feedHeaders.delete("content-length");
    feedHeaders.set("etag", feedEtag);
    // if-match-412-2026-12-22 (feeds): deferred from the
    // generic block because the served validator is the
    // computed feedEtag, not the Pages ETag; strong
    // comparison, before If-None-Match.
    const feedIfMatch =
      context.request.headers.get("if-match");
    if (feedIfMatch &&
        !feedIfMatch.split(",").map((v) => v.trim())
          .some((v) => v === "*" || v === feedEtag)) {
      const h = new Headers(feedHeaders);
      h.delete("content-length");
      h.delete("content-encoding");
      h.set("content-type", "text/plain; charset=utf-8");
      h.set("cache-control", "no-store");
      return new Response(
        context.request.method === "HEAD"
          ? null : "Precondition Failed\n",
        { status: 412, statusText: "Precondition Failed",
          headers: h });
    }
    const feedInm = context.request.headers.get("if-none-match");
    if (feedInm && feedInm.split(",").some((v) => {
          v = v.trim();
          return v === "*" || v === feedEtag ||
            v === "W/" + feedEtag;
        })) {
      return new Response(null,
        { status: 304, statusText: "Not Modified",
          headers: feedHeaders });
    }
    // machine-range-2026-12-22 (feeds): same single-range
    // serving over the final rewritten feed bytes.
    if (context.request.method === "GET") {
      const feedRange = machineRangeResponse(
        context.request, feedBytes, feedHeaders);
      if (feedRange) return feedRange;
    }
    return new Response(
      context.request.method === "HEAD" ? null : feedText,
      { status: res.status, statusText: res.statusText,
        headers: feedHeaders });
  }
  // machine-range-2026-12-22 (root files): sitemap.xml
  // (13.5 MB), llms.txt and the other root/.well-known
  // machine files ignored Range entirely; read the body
  // only when a Range header is actually present. Feeds
  // already returned above; robots.txt 206 from Pages is
  // status 206 here and passes through untouched.
  if (context.request.method === "GET" &&
      res.status === 200 &&
      PUBLIC_MACHINE_CORS.test(url.pathname) &&
      context.request.headers.get("range")) {
    const machineBytes = new Uint8Array(
      await res.arrayBuffer());
    const machineRange = machineRangeResponse(
      context.request, machineBytes, res.headers);
    if (machineRange) return machineRange;
    return new Response(machineBytes,
      { status: res.status, statusText: res.statusText,
        headers: res.headers });
  }
  return res;
}
