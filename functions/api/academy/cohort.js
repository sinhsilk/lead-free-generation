// POST /api/academy/cohort — register for a 4-week Academy cohort by
// faculty and language. Returns a registration code. No start date is
// promised: cohorts are scheduled when a group forms, and registrants
// are emailed. Optional organisation referral code is tracked.
// GET /api/academy/cohort?code=COH-XXXXXXXX — registration status.
import { json, registry, FACULTIES, LANGS, AUDIENCES, clean, validEmail,
  readBody, rateOk, newCode, today } from "../../_lib/academy-common.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);

// form-post-code-291-20261228: status lookup by code travels in the POST
// body, never the URL. A lookup body carries only code/cert (+lookup flag);
// submission bodies always carry name/org fields, so they never match.
function isLookupBody(body) {
  if (!body || typeof body !== "object") return false;
  if (body.lookup === true || body.lookup === "1") return true;
  const keys = Object.keys(body).filter(function (k) {
    return ["code", "cert", "attest", "website", "website_hp"].indexOf(k) === -1;
  });
  return keys.length === 0 && !!(body.code || body.cert);
}

  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  if (isLookupBody(body)) return lookupStatus(kv, body.code);
  if (body.website) return json({ ok: true }); // honeypot
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const faculty = clean(body.faculty, 4).toUpperCase();
  const language = LANGS.includes(body.language) ? body.language : "en";
  const audience = AUDIENCES.includes(body.audience) ? body.audience : "community";
  const referral = clean(body.referral, 20).toUpperCase();
  if (name.length < 2) return json({ error: "bad_name" }, 400);
  if (!validEmail(email)) return json({ error: "bad_email" }, 400);
  if (!FACULTIES[faculty]) return json({ error: "bad_faculty" }, 400);
  if (body.attest !== true) return json({ error: "attest_required" }, 400);
  if (!(await rateOk(kv, request, "cohort", 20))) {
    return json({ error: "rate_limited" }, 429);
  }
  let referralOk = false;
  if (/^LFG-ORG-[A-Z2-9]{6}$/.test(referral)) {
    const raw = await kv.get("ref:" + referral);
    if (raw) {
      referralOk = true;
      const r = JSON.parse(raw);
      r.registrations = (r.registrations || 0) + 1;
      await kv.put("ref:" + referral, JSON.stringify(r));
    }
  }
  const code = await newCode(kv, "COH-", "cohort:", 8);
  if (!code) return json({ error: "code_collision" }, 500);
  const rec = { code, name, email, faculty, language, audience,
    referral: referralOk ? referral : null, status: "registered",
    date: today() };
  await kv.put("cohort:" + code, JSON.stringify(rec));
  return json({ ok: true, code, status: rec.status, faculty, language,
    referral_tracked: referralOk,
    note: "Registered. Your 4-week cohort is scheduled when a group in your faculty and language forms; we email you the start date. No date is promised before that." });
}

async function lookupStatus(kv, codeIn) {
  const code = clean(codeIn, 20).toUpperCase();
  if (!/^COH-[A-Z2-9]{8}$/.test(code)) return json({ found: false, code });
  const raw = await kv.get("cohort:" + code);
  if (!raw) return json({ found: false, code });
  const r = JSON.parse(raw);
  return json({ found: true, code, status: r.status, faculty: r.faculty,
    language: r.language, date: r.date });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  return lookupStatus(kv, new URL(request.url).searchParams.get("code"));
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
