// GET /api/verify?code=LFG-... — look the code up in the registry.
// Every programme's own certificate verifies here: faculty levels
// (FND/PRC/COO/TRA/ADV), pathway completion (PWY) and open-course track
// completion (TRK). A code is valid only if the server issued it and it
// is in the registry; invented codes are rejected. Revoked, suspended
// and expired records report their status. Legacy pre-Academy records
// verify as legacy, never as a faculty award.
// Public lookup never returns the examination score (18/12/2026):
// valid/name/programme/level/dates/status only. The score stays
// in the registry record and the holder's own notification.
import { json, registry } from "../_lib/exam-common.js";
import { readBody } from "../_lib/academy-common.js";
import { CERT_RE, parseCode, certTitleFor, accentFor } from "../_lib/programmes.js";

async function verifyStatus(kv, codeIn) {
  const code = String(codeIn || "").replace(/\s+/g, "").toUpperCase();
  if (!CERT_RE.test(code)) return json({ valid: false, code });
  const raw = await kv.get("cert:" + code);
  if (!raw) return json({ valid: false, code });
  const r = JSON.parse(raw);
  if (r.test === true || /\btest\b|test learner|notification check/i.test(r.name || ""))
    return json({ valid: false, code, test: true });
  const parsed = parseCode(code);
  const base = {
    code, name: r.name, kind: r.kind || parsed.kind,
    level: r.level || null,
    date: r.date, faculty: r.faculty || null,
    pathway: r.pathway || null, track: r.track || null,
    programme: r.programme || null,
    cert_title: certTitleFor(r, code), accent: accentFor(r, code),
    constituents: r.constituents || null,
    expiry: r.expiry || null, status: r.status || "valid",
    // cert-bilingual-en-vi-20261227: bilingual face fields, no score.
    country: r.country || null,
    cert_bilingual: r.cert_bilingual || null,
    programme_vi: r.programme_vi || null,
    cert_title_vi: r.cert_title_vi || null,
    revoked_date: r.revoked_date || null,
  };
  if (r.status === "pending_portfolio")
    return json(Object.assign({ valid: false, pending: true,
      next_step: "portfolio_viva" }, base));
  if (r.status === "suspended")
    return json(Object.assign({ valid: false, suspended: true }, base));
  if (r.status === "revoked")
    return json(Object.assign({ valid: false, revoked: true }, base));
  if (r.expiry && new Date().toISOString().slice(0, 10) > r.expiry)
    return json(Object.assign({ valid: false, expired: true }, base));
  return json(Object.assign({ valid: true }, base));
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  return verifyStatus(kv, new URL(request.url).searchParams.get("code"));
}

// form-post-code-291-20261228: code in POST body, never the URL.
export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  return verifyStatus(kv, body.code);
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
