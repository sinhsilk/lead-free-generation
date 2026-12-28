// GET /api/academy/badge?code=LFG-... — digital badge data tied to a
// real registry certificate of any programme (faculty level, pathway or
// open-course track). A badge exists only for a valid, unexpired,
// unrevoked certificate; anything else returns its status and no badge.
import { json, registry, clean, readBody } from "../../_lib/academy-common.js";
import { CERT_RE, parseCode, certTitleFor, accentFor } from "../../_lib/programmes.js";

async function badgeStatus(kv, codeIn) {
  const code = clean(codeIn, 40).replace(/\s+/g, "").toUpperCase();
  if (!CERT_RE.test(code)) return json({ badge: false, code, status: "not_found" });
  const raw = await kv.get("cert:" + code);
  if (!raw) return json({ badge: false, code, status: "not_found" });
  const r = JSON.parse(raw);
  const status = r.status || "valid";
  const expired = r.expiry && new Date().toISOString().slice(0, 10) > r.expiry;
  if (status !== "valid" || expired) {
    return json({ badge: false, code, status: expired ? "expired" : status,
      cert_title: certTitleFor(r, code),
      expiry: r.expiry || null, revoked_date: r.revoked_date || null });
  }
  const parsed = parseCode(code);
  const verifyUrl = "https://leadfreegeneration.org/verify/?code=" + code;
  const badgeUrl = "https://leadfreegeneration.org/academy/badge/?code=" + code;
  const title = certTitleFor(r, code);
  return json({ badge: true, code, name: r.name, kind: r.kind || parsed.kind,
    level: r.level || null, faculty: r.faculty || null,
    pathway: r.pathway || null, track: r.track || null,
    programme: r.programme || null, cert_title: title,
    accent: accentFor(r, code),
    date: r.date, expiry: r.expiry || null, status: "valid",
    verify_url: verifyUrl, badge_url: badgeUrl,
    share_text: "I earned the " + title +
      " from Lead-Free Generation Academy (free, verifiable): " + badgeUrl,
    linkedin_share: "https://www.linkedin.com/sharing/share-offsite/?url=" +
      encodeURIComponent(badgeUrl) });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  return badgeStatus(kv, new URL(request.url).searchParams.get("code"));
}

// form-post-code-291-20261228: code in POST body, never the URL.
export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  return badgeStatus(kv, body.code);
}

// api-head-mirror-2026-12-22: Pages does not route HEAD to
// onRequestGet (the static HTML 404 answered live while GET
// answers JSON), so mirror GET here: same status and headers,
// Content-Length from the GET body, no body. The GET handler
// above is read-only.
export async function onRequestHead(context) {
  const res = await onRequestGet(context);
  const body = await res.arrayBuffer();
  const headers = new Headers(res.headers);
  headers.set("content-length", String(body.byteLength));
  return new Response(null, { status: res.status,
    statusText: res.statusText, headers });
}
