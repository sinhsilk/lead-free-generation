// POST /api/exam/submit — grade an official sitting on the server.
// Pass: score >= 80% AND every safety question correct. On a pass the
// certificate is issued here and written to the registry KV; the code is
// random and only valid because it exists in the registry. One level is
// issued online (Foundation); Educator/Coordinator need an evidence process
// that is not open yet, so they are not self-selected. A sitting can be
// submitted once only; explanations are not returned for the official exam.
// Eligibility is re-checked here before anything is issued (adult 18+
// confirmation on record, Foundation prerequisite still valid for named
// Practitioner/Coordinator, learning still recorded complete), so a
// sitting opened before a revocation cannot mint a certificate.
import { BANKS } from "../../_lib/exam-bank.js";
import { PROG_BANKS } from "../../_lib/esg-carbon-bank.js";
import { ENV_PROG_BANKS } from "../../_lib/env-wave23-bank.js";
import { VN_PROG_BANKS } from "../../_lib/vn-programme-bank.js"; // vn-programme-20261227
const ALL_PROG_BANKS = { ...PROG_BANKS, ...ENV_PROG_BANKS, ...VN_PROG_BANKS };
import { json, randomCodePart, registry, FACULTIES } from "../../_lib/exam-common.js";
import { facultyCertTitle, NAMED_PROGRAMMES, namedCertTitle, certFaceFieldsForProgramme } from "../../_lib/programmes.js";
import { notifyCertificateIssued } from "../../_lib/cert-notify.js";
import { linkCertificate, recordAttempt } from "../../_lib/account.js";
import { adultConfirmed, foundationPrerequisite,
  learningComplete } from "../../_lib/assessment.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "bad_json" }, 400); }
  const token = String((body && body.token) || "");
  if (!/^[a-f0-9]{48}$/.test(token)) return json({ error: "bad_token" }, 400);
  const raw = await kv.get("sess:" + token);
  if (!raw) return json({ error: "session_expired" }, 410);
  await kv.delete("sess:" + token); // one submission per sitting
  const sess = JSON.parse(raw);
  if (Date.now() > sess.deadline + 60000) return json({ error: "time_expired" }, 410);

  const programme = NAMED_PROGRAMMES[sess.programme] ? sess.programme : null;
  const faculty = programme ? NAMED_PROGRAMMES[programme].faculty
    : (FACULTIES[sess.faculty] ? sess.faculty : "CHD");

  if (!(await adultConfirmed(kv, sess.acctKey)))
    return json({ error: "adult_confirmation_required" }, 403);
  const who = { key: sess.acctKey,
    acct: { id: sess.acctId, name: sess.name, certs: [], progress: {} } };
  const foundation = await foundationPrerequisite(kv, who, programme);
  if (!foundation.ok)
    return json({ error: foundation.error, faculty: foundation.faculty }, 403);
  const learning = await learningComplete(kv, who, programme, faculty);
  if (!learning.ok)
    return json({ error: learning.error, path: learning.path,
      done: learning.done, missing: learning.missing }, 403);
  const BANK = programme ? ALL_PROG_BANKS[programme] : BANKS[faculty];
  const answers = (body && body.answers) || {};
  const byId = {};
  for (const q of BANK) byId[q.id] = q;
  let correct = 0, safetyOk = 0, safetyTotal = 0;
  const weak = {};
  for (const id of sess.ids) {
    const q = byId[id];
    if (!q) continue;
    const src = q[sess.qlang] || q.en;
    const disp = answers[id];
    const orig = Number.isInteger(disp) && sess.perms[id] ? sess.perms[id][disp] : -1;
    const ok = orig === src.answer;
    if (ok) correct++; else weak[q.module] = (weak[q.module] || 0) + 1;
    if (q.safety) { safetyTotal++; if (ok) safetyOk++; }
  }
  const total = sess.ids.length;
  // A paper that does not match the blueprint it was drawn under (total
  // and exactly 6 safety questions) is never graded into a certificate.
  if (sess.blueprint && (total !== sess.blueprint.total ||
      safetyTotal !== sess.blueprint.safety))
    return json({ error: "paper_invalid" }, 500);
  const score = Math.round((correct / total) * 100);
  const passed = score >= 80 && safetyOk === safetyTotal;
  const result = {
    passed, score, correct, total, safetyOk, safetyTotal,
    weakModules: Object.keys(weak).map(Number).sort(),
  };
  if (!passed) {
    if (sess.acctKey) await recordAttempt(kv, sess.acctKey, {
      date: new Date().toISOString().slice(0, 10), kind: programme ? "programme" : "faculty",
      programme: programme ? NAMED_PROGRAMMES[programme].name : FACULTIES[faculty].name,
      score, passed: false });
    return json(result);
  }

  const now = new Date();
  const ymd = now.getUTCFullYear() +
    String(now.getUTCMonth() + 1).padStart(2, "0") +
    String(now.getUTCDate()).padStart(2, "0");
  let code = null;
  for (let attempt = 0; attempt < 5 && !code; attempt++) {
    const candidate = programme
      ? "LFG-" + faculty + "-" + programme + "-" + ymd + "-" + ({ practitioner: "PRC", coordinator: "COO" }[NAMED_PROGRAMMES[programme].level] || "FND") + "-" + randomCodePart(8)
      : "LFG-" + faculty + "-" + ymd + "-FND-" + randomCodePart(8);
    if (!(await kv.get("cert:" + candidate))) code = candidate;
  }
  if (!code) return json({ error: "code_collision" }, 500);
  const expiry = new Date(now); expiry.setUTCFullYear(expiry.getUTCFullYear() + 3);
  const record = {
    name: sess.name, kind: programme ? "programme" : "faculty",
    level: programme && NAMED_PROGRAMMES[programme].level ? NAMED_PROGRAMMES[programme].level[0].toUpperCase() + NAMED_PROGRAMMES[programme].level.slice(1) : "Foundation",
    level_slug: programme && NAMED_PROGRAMMES[programme].level ? NAMED_PROGRAMMES[programme].level : "foundation", score,
    faculty, programme_code: programme,
    programme: programme ? NAMED_PROGRAMMES[programme].name : FACULTIES[faculty].name,
    cert_title: programme ? namedCertTitle(programme)
      : facultyCertTitle(faculty, "foundation"),
    accent: programme ? NAMED_PROGRAMMES[programme].accent : FACULTIES[faculty].accent,
    basis: "Completing the Lead-Free Generation Academy programme " +
      (programme ? NAMED_PROGRAMMES[programme].name : FACULTIES[faculty].name) +
      " (" + faculty + " faculty) and passing its online examination",
    date: now.toISOString().slice(0, 10),
    expiry: expiry.toISOString().slice(0, 10),
    status: programme && NAMED_PROGRAMMES[programme].level && NAMED_PROGRAMMES[programme].level !== "foundation" ? "pending_portfolio" : "valid",
    ...certFaceFieldsForProgramme(programme), // cert-bilingual-en-vi-20261227
    acct: sess.acctId || null, email: sess.email || null,
  };
  if (/\btest\b|test learner|notification check/i.test(record.name || "")) {
    record.test = true; record.status = "revoked";
    record.revoked_date = record.date;
  }
  await kv.put("cert:" + code, JSON.stringify(record));
  if (sess.acctKey) {
    await linkCertificate(kv, sess.acctKey, code);
    await recordAttempt(kv, sess.acctKey, {
      date: record.date, kind: record.kind, programme: record.programme,
      score, passed: true, code });
  }
  if (record.status === "valid") await notifyCertificateIssued(env, kv, code, record);
  if (record.status === "pending_portfolio") { result.pending = true; result.next_step = "portfolio_viva"; }
  result.certificate = Object.assign({ code }, record);
  return json(result);
}
