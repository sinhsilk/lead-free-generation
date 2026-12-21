// POST /api/academy/referral — issue an organisation referral code
// (LFG-ORG-XXXXXX). No commission, no multi-level scheme: the code
// only counts how many cohort registrations arrived through an
// organisation, so schools and partners can see their reach.
// GET /api/academy/referral?code=LFG-ORG-XXXXXX — public count only.
import { json, registry, clean, validEmail, readBody, rateOk, newCode,
  today } from "../../_lib/academy-common.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  if (body.website) return json({ ok: true }); // honeypot
  const org = clean(body.org, 100);
  const email = clean(body.email, 120).toLowerCase();
  if (org.length < 2) return json({ error: "bad_org" }, 400);
  if (!validEmail(email)) return json({ error: "bad_email" }, 400);
  if (!(await rateOk(kv, request, "referral", 10))) {
    return json({ error: "rate_limited" }, 429);
  }
  const code = await newCode(kv, "LFG-ORG-", "ref:", 6);
  if (!code) return json({ error: "code_collision" }, 500);
  const rec = { code, org, email, registrations: 0, date: today() };
  await kv.put("ref:" + code, JSON.stringify(rec));
  return json({ ok: true, code, org,
    note: "Share this code with your learners. It only counts registrations; there is no commission and no multi-level scheme." });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const code = clean(new URL(request.url).searchParams.get("code"), 20).toUpperCase();
  if (!/^LFG-ORG-[A-Z2-9]{6}$/.test(code)) return json({ found: false, code });
  const raw = await kv.get("ref:" + code);
  if (!raw) return json({ found: false, code });
  const r = JSON.parse(raw);
  return json({ found: true, code, org: r.org,
    registrations: r.registrations || 0, date: r.date });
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
