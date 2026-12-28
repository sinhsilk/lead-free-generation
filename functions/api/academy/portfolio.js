// POST /api/academy/portfolio — Stage 2 for Practitioner/Coordinator
// named programmes: a learner who passed the 40-question exam holds a
// pending_portfolio certificate number (not yet valid). Here they submit
// portfolio/project evidence (link and/or text) with an attestation; it
// enters the same APP- queue as apply.js (app: prefix, one active
// application per certificate). GET ?code=APP-XXXXXXXX or ?cert=LFG-...
// returns status only, never evidence or email. The certificate becomes
// valid only when the Assessment Board approves via
// /api/academy/portfolio-review; until then /api/verify answers
// valid:false, pending:true. Test records may queue (flagged) but can
// never be approved or emailed.
import { json, registry, LANGS, clean, validEmail, readBody, rateOk,
  newCode, today } from "../../_lib/academy-common.js";
import { parseCode, sameName, certTitleFor } from "../../_lib/programmes.js";
import { isTestRecord } from "../../_lib/cert-notify.js";

const ACTIVE = ["queued_portfolio", "under_review"];
const NOTE = {
  queued_portfolio: "Portfolio received into the Assessment Board queue. " +
    "Your certificate is not valid yet: it is issued only after the Board " +
    "marks the portfolio (pass 70/100, safety zero fails) and completes " +
    "your viva. Keep your APP code to check status.",
  under_review: "Your portfolio is under review by the Assessment Board. " +
    "Your certificate is not valid yet.",
  approved: "Approved. Your certificate is now valid; verify it by its number.",
  needs_revision: "The Board asks for a revised portfolio. Read the feedback, " +
    "then submit again with the same pending certificate number.",
  rejected: "The Board did not approve this portfolio. Read the feedback; " +
    "you may submit a new portfolio with the same pending number.",
};

function publicStatus(r) {
  return { found: true, code: r.code, status: r.status, cert: r.cert,
    faculty: r.faculty, level: r.level_slug, programme: r.programme,
    cert_title: r.cert_title, date: r.date,
    feedback: (r.status === "needs_revision" || r.status === "rejected")
      ? (r.review_note || null) : null,
    next_step: r.status === "approved" ? "verify_certificate"
      : ACTIVE.includes(r.status) ? "await_board_review" : "resubmit_portfolio",
    note: NOTE[r.status] || undefined };
}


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

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  if (isLookupBody(body))
    return lookupStatus(kv, body.code, body.cert || body.code);
  if (body.website) return json({ ok: true }); // honeypot
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const cert = clean(body.cert, 60).replace(/\s+/g, "").toUpperCase();
  const programmeCode = clean(body.programme_code, 12).toUpperCase();
  const evidence = clean(body.evidence, 4000);
  const evidenceUrl = clean(body.evidence_url, 500);
  const language = LANGS.includes(body.language) ? body.language : "en";
  if (name.length < 2) return json({ error: "bad_name" }, 400);
  if (!validEmail(email)) return json({ error: "bad_email" }, 400);
  if (body.attest !== true) return json({ error: "attest_required" }, 400);
  if (evidenceUrl && !/^https:\/\/[^\s]+\.[^\s]+$/.test(evidenceUrl))
    return json({ error: "bad_evidence_url" }, 400);
  if (evidence.length < 50 && !evidenceUrl)
    return json({ error: "evidence_too_short" }, 400);
  const parsed = parseCode(cert);
  if (!parsed || parsed.kind !== "programme" ||
      !["practitioner", "coordinator"].includes(parsed.levelSlug))
    return json({ error: "bad_pending_cert" }, 400);
  if (programmeCode && programmeCode !== parsed.programmeCode)
    return json({ error: "cert_wrong_programme" }, 400);
  const raw = await kv.get("cert:" + cert);
  if (!raw) return json({ error: "cert_not_in_registry" }, 400);
  const rec = JSON.parse(raw);
  if (rec.status === "valid")
    return json({ error: "cert_already_valid" }, 409);
  if (rec.status !== "pending_portfolio")
    return json({ error: "cert_not_pending", status: rec.status || null }, 400);
  if (!sameName(rec.name, name))
    return json({ error: "cert_name_mismatch" }, 400);
  if (!(await rateOk(kv, request, "portfolio", 10)))
    return json({ error: "rate_limited" }, 429);
  // One active application per certificate: resubmitting while queued
  // returns the existing APP code instead of duplicating the queue.
  const prevCode = await kv.get("appbycert:" + cert);
  if (prevCode) {
    const prevRaw = await kv.get("app:" + prevCode);
    if (prevRaw) {
      const prev = JSON.parse(prevRaw);
      if (ACTIVE.includes(prev.status))
        return json(Object.assign({ ok: true, duplicate: true },
          publicStatus(prev)));
      if (prev.status === "approved")
        return json({ error: "cert_already_valid" }, 409);
    }
  }
  const code = await newCode(kv, "APP-", "app:", 8);
  if (!code) return json({ error: "code_collision" }, 500);
  const app = { code, kind: "portfolio", cert, name, email,
    faculty: rec.faculty || parsed.faculty,
    programme_code: parsed.programmeCode,
    programme: rec.programme || null,
    level: rec.level || parsed.levelSlug, level_slug: parsed.levelSlug,
    cert_title: certTitleFor(rec, cert),
    evidence, evidence_url: evidenceUrl || null, language,
    status: "queued_portfolio", date: today() };
  if (isTestRecord(rec)) app.test = true;
  await kv.put("app:" + code, JSON.stringify(app));
  await kv.put("appbycert:" + cert, code);
  return json(Object.assign({ ok: true }, publicStatus(app)));
}

async function lookupStatus(kv, codeIn, certIn) {
  let code = clean(codeIn, 20).toUpperCase();
  const cert = clean(certIn, 60).replace(/\s+/g, "").toUpperCase();
  if (!/^APP-[A-Z2-9]{8}$/.test(code)) {
    if (!parseCode(cert)) return json({ found: false, code: code || cert });
    code = await kv.get("appbycert:" + cert);
    if (!code) {
      const raw = await kv.get("cert:" + cert);
      if (!raw) return json({ found: false, code: cert });
      const rec = JSON.parse(raw);
      return json({ found: true, code: null, cert,
        status: rec.status === "pending_portfolio"
          ? "awaiting_portfolio" : (rec.status || "valid"),
        cert_title: certTitleFor(rec, cert),
        next_step: rec.status === "pending_portfolio"
          ? "submit_portfolio" : "verify_certificate" });
    }
  }
  const raw = await kv.get("app:" + code);
  if (!raw) return json({ found: false, code });
  const r = JSON.parse(raw);
  if (r.kind !== "portfolio") return json({ found: false, code });
  return json(publicStatus(r));
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const q = new URL(request.url).searchParams;
  return lookupStatus(kv, q.get("code"), q.get("cert") || q.get("code"));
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
