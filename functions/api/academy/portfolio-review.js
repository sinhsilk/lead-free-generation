// /api/academy/portfolio-review — Assessment Board only.
// Protection: Authorization: Bearer <ACADEMY_ADMIN_TOKEN>, a Pages
// secret exactly like RESEND_API_KEY. Fail-closed: while the secret is
// unset every call is 503 and nothing can be approved (the learner
// queue in portfolio.js still accepts submissions). There is no other
// route that flips a pending certificate to valid.
//   GET  ?status=queued_portfolio  -> queue (evidence included, admin only)
//   POST {app, decision, reviewer, score, viva_completed, viva_date,
//         safety_zero, note}
// Approve gates: portfolio APP in queue/under review, certificate still
// pending_portfolio, viva completed, rubric score >= 70, no safety zero,
// never a test record. Approval flips the record to valid (issue date =
// approval date, expiry +3 years, exam date preserved) and only then
// emails contact@leadfreegeneration.org via cert-notify (dedupe + test
// guards there are a second layer). Reject / needs_revision keep the
// certificate pending so the learner can resubmit; feedback is stored.
import { json, registry, clean, readBody, rateOk, today }
  from "../../_lib/academy-common.js";
import { notifyCertificateIssued, isTestRecord }
  from "../../_lib/cert-notify.js";

function tokenOk(request, env) {
  const want = env && env.ACADEMY_ADMIN_TOKEN;
  if (!want) return null; // not configured: fail closed
  const got = (request.headers.get("Authorization") || "")
    .replace(/^Bearer\s+/i, "");
  if (got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++)
    diff |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return diff === 0;
}

async function guard(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return { error: json({ error: "registry_unavailable" }, 503) };
  if (!(await rateOk(kv, request, "portfolio-review", 60)))
    return { error: json({ error: "rate_limited" }, 429) };
  const ok = tokenOk(request, env);
  if (ok === null)
    return { error: json({ error: "admin_not_configured" }, 503) };
  if (!ok) return { error: json({ error: "unauthorized" }, 401) };
  return { kv };
}

export async function onRequestGet(context) {
  const g = await guard(context);
  if (g.error) return g.error;
  const status = clean(new URL(context.request.url).searchParams
    .get("status"), 30) || "queued_portfolio";
  const list = await g.kv.list({ prefix: "app:", limit: 100 });
  const items = [];
  for (const k of list.keys) {
    let r = null;
    try { r = JSON.parse(await g.kv.get(k.name)); } catch (e) {}
    if (r && r.kind === "portfolio" &&
        (status === "all" || r.status === status)) items.push(r);
  }
  items.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return json({ ok: true, status, count: items.length, items });
}

export async function onRequestPost(context) {
  const g = await guard(context);
  if (g.error) return g.error;
  const { request, env } = context;
  const kv = g.kv;
  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  const appCode = clean(body.app, 20).toUpperCase();
  const decision = clean(body.decision, 20).toLowerCase();
  const reviewer = clean(body.reviewer, 80);
  const note = clean(body.note, 2000);
  if (!/^APP-[A-Z2-9]{8}$/.test(appCode))
    return json({ error: "bad_app_code" }, 400);
  if (!["approve", "reject", "needs_revision", "under_review"]
      .includes(decision))
    return json({ error: "bad_decision" }, 400);
  if (reviewer.length < 2) return json({ error: "reviewer_required" }, 400);
  const rawApp = await kv.get("app:" + appCode);
  if (!rawApp) return json({ error: "app_not_found" }, 404);
  const app = JSON.parse(rawApp);
  if (app.kind !== "portfolio") return json({ error: "not_portfolio" }, 400);
  const rawCert = await kv.get("cert:" + app.cert);
  if (!rawCert) return json({ error: "cert_not_in_registry" }, 404);
  const rec = JSON.parse(rawCert);

  if (decision === "under_review") {
    if (app.status !== "queued_portfolio")
      return json({ error: "app_not_queued", status: app.status }, 409);
    app.status = "under_review"; app.reviewer = reviewer;
    await kv.put("app:" + appCode, JSON.stringify(app));
    return json({ ok: true, app: appCode, status: app.status, cert: app.cert });
  }
  if (decision === "reject" || decision === "needs_revision") {
    if (!["queued_portfolio", "under_review"].includes(app.status))
      return json({ error: "app_not_in_queue", status: app.status }, 409);
    if (note.length < 10)
      return json({ error: "feedback_required" }, 400);
    app.status = decision === "reject" ? "rejected" : "needs_revision";
    app.reviewer = reviewer; app.review_note = note;
    app.review_date = today();
    if (body.score != null) app.score = Number(body.score);
    await kv.put("app:" + appCode, JSON.stringify(app));
    return json({ ok: true, app: appCode, status: app.status,
      cert: app.cert, cert_status: rec.status });
  }
  // approve
  if (app.status === "approved" && rec.status === "valid")
    return json({ ok: true, already_approved: true, app: appCode,
      cert: app.cert, status: "valid" });
  if (!["queued_portfolio", "under_review"].includes(app.status))
    return json({ error: "app_not_in_queue", status: app.status }, 409);
  if (app.test === true || isTestRecord(rec))
    return json({ error: "test_record_no_issue" }, 409);
  if (rec.status !== "pending_portfolio")
    return json({ error: "cert_not_pending", status: rec.status }, 409);
  const score = Number(body.score);
  if (body.viva_completed !== true)
    return json({ error: "viva_not_completed" }, 400);
  if (!Number.isFinite(score) || score < 70 || score > 100)
    return json({ error: "score_below_pass" }, 400);
  if (body.safety_zero === true)
    return json({ error: "safety_zero_fails" }, 400);
  const now = new Date();
  const expiry = new Date(now);
  expiry.setUTCFullYear(expiry.getUTCFullYear() + 3);
  rec.exam_date = rec.exam_date || rec.date;
  rec.date = now.toISOString().slice(0, 10);
  rec.expiry = expiry.toISOString().slice(0, 10);
  rec.status = "valid";
  rec.portfolio_app = appCode;
  rec.portfolio_score = score;
  rec.viva_date = clean(body.viva_date, 10) || rec.date;
  rec.approved_date = rec.date;
  rec.basis = String(rec.basis || "").replace(
    "passing its online examination",
    "passing its online examination, portfolio/project assessment " +
    "and viva approved by the Assessment Board");
  await kv.put("cert:" + app.cert, JSON.stringify(rec));
  app.status = "approved"; app.reviewer = reviewer; app.score = score;
  app.review_note = note || null; app.review_date = rec.date;
  await kv.put("app:" + appCode, JSON.stringify(app));
  // Email contact@ only now that the certificate is valid. Test and
  // duplicate notifications are refused inside cert-notify.
  const notified = await notifyCertificateIssued(env, kv, app.cert, rec);
  return json({ ok: true, app: appCode, cert: app.cert, status: "valid",
    score, date: rec.date, expiry: rec.expiry, notified });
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
