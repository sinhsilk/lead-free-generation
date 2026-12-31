// Shared server assessment engine (17/12/2026): pathway integrative
// assessment and open-course track assessment. Questions are drawn from
// the programme's own scenario bank plus its constituent faculty banks,
// graded on the server, and certificates are issued into the same
// registry as Foundation certificates. Attempt rule (Regulations):
// maximum 3 official attempts per programme in 30 days, at least 7 days
// apart, enforced per learner ACCOUNT (31/12/2026; previously per
// candidate name + IP, which a name spelling or a new IP evaded).
import { BANKS } from "./exam-bank.js";
import { PATHWAY_BANK, TRACK_BANK } from "./scenario-bank.js";
import { json, shuffle, randomToken, randomCodePart } from "./exam-common.js";
import { notifyCertificateIssued } from "./cert-notify.js";
import { requireAccount, linkCertificate, recordAttempt,
  accountCertCodes, accountProgress } from "./account.js";
import { PATHWAYS, TRACKS, pathwayCertTitle, trackCertTitle,
  sameName, recordUsable, foundationFacultyRequired,
  isUsableFoundationRecord, learningPathFor, progressComplete,
  trackLearningPaths } from "./programmes.js";

// Attempt gate keyed by the learner account id, never by name or IP:
// changing the certificate-name spelling or the network must not reset
// the limit. Callers must pass the authenticated account id; without one
// the gate fails closed.
export async function attemptGate(kv, programmeKey, accountId) {
  if (!accountId) return { ok: false, error: "login_required" };
  const key = "att:" + programmeKey + ":acct:" + accountId;
  const now = Date.now();
  let rec = { n: 0, first: now, last: 0 };
  try { const raw = await kv.get(key); if (raw) rec = JSON.parse(raw); } catch (e) {}
  if (now - rec.first > 30 * 86400000) rec = { n: 0, first: now, last: 0 };
  if (rec.n >= 3) return { ok: false, error: "attempt_limit_30d" };
  if (rec.last && now - rec.last < 7 * 86400000)
    return { ok: false, error: "attempt_too_soon_7d" };
  rec.n += 1; rec.last = now;
  await kv.put(key, JSON.stringify(rec), { expirationTtl: 31 * 86400 });
  return { ok: true };
}

// ---------- server-side eligibility gates (31/12/2026) ----------
// Certification is adults-only (18+). The honour declaration alone no
// longer opens an examination: the client must send an explicit
// adult:true confirmation, which is recorded against the account in KV
// (timestamp only; no date of birth is collected, per the Regulations)
// and re-checked when the certificate is issued. A confirmation already
// on record for the account satisfies later sittings; an explicit
// adult:false is always refused.
export async function confirmAdult(kv, who, body) {
  // JSON clients send adult:true; a no-JS form post sends "true"/"on".
  const adult = body ? body.adult : null;
  if (adult === false || adult === "false")
    return { ok: false, error: "adult_required" };
  const key = "acctadult:" + who.key;
  const raw = await kv.get(key);
  if (raw) {
    try { return { ok: true, confirmed_at: JSON.parse(raw).confirmed_at || null }; }
    catch (e) { return { ok: true, confirmed_at: null }; }
  }
  if (!(adult === true || adult === "true" || adult === "on" || adult === 1))
    return { ok: false, error: "adult_confirmation_required" };
  const rec = { confirmed_at: new Date().toISOString(), version: 1 };
  await kv.put(key, JSON.stringify(rec));
  return { ok: true, confirmed_at: rec.confirmed_at };
}
export async function adultConfirmed(kv, acctKey) {
  if (!acctKey) return false;
  return !!(await kv.get("acctadult:" + acctKey));
}

// Named Practitioner/Coordinator gate: a valid Foundation certificate in
// the same faculty, held by THIS account (linked in the account's
// certificate list, not claimed by another account, same name).
export async function foundationPrerequisite(kv, who, programme) {
  const faculty = foundationFacultyRequired(programme);
  if (!faculty) return { ok: true, faculty: null, code: null };
  const today = new Date().toISOString().slice(0, 10);
  const codes = await accountCertCodes(kv, who.key, who.acct);
  for (const code of codes) {
    let rec = null;
    try { const raw = await kv.get("cert:" + code); if (raw) rec = JSON.parse(raw); }
    catch (e) { rec = null; }
    if (rec && isUsableFoundationRecord(rec, faculty, today) &&
        sameName(rec.name, who.acct.name) &&
        (!rec.acct || !who.acct.id || rec.acct === who.acct.id))
      return { ok: true, faculty, code };
  }
  return { ok: false, error: "foundation_required", faculty, code: null };
}

// Learning-completion gate: all six module lessons of the programme (or
// faculty) page must be recorded complete in the account's server-side
// progress before the official examination opens. "Complete" means
// server-verified: each module tick was recorded only after the
// learner answered that module's two end-of-module lesson-check
// questions both correctly (module-check.js). Neither the honour declaration nor a
// self-declared progress_save tick is evidence of learning.
export async function learningComplete(kv, who, programme, faculty) {
  const path = learningPathFor(programme, faculty);
  const progress = await accountProgress(kv, who.key, who.acct);
  const r = progressComplete(progress, path, 6);
  return { ok: r.complete,
    error: r.complete ? null : "learning_incomplete",
    path, done: r.done, missing: r.missing };
}

// Open-course track learning gate (31/12/2026): tracks previously had
// no learning gate at all -- honour + adult confirmation opened the
// assessment. A track now requires all six server-verified modules
// of each constituent faculty page (TRACKS[code].faculties: PAR->CHD,
// TEA->EDU, JOU->RES+CHD) before its assessment opens.
export async function trackLearningComplete(kv, who, code) {
  const progress = await accountProgress(kv, who.key, who.acct);
  const missing = [];
  for (const path of trackLearningPaths(code)) {
    const r = progressComplete(progress, path, 6);
    if (!r.complete) missing.push({ path, missing: r.missing });
  }
  return { ok: missing.length === 0,
    error: missing.length === 0 ? null : "learning_incomplete", missing };
}

function pickFacultyQuestions(faculties, count) {
  // Spread across constituent faculties; keep at least 2 safety questions.
  const pools = faculties.map((f) => shuffle(BANKS[f] || []));
  const picked = [];
  const seen = new Set();
  function take(pred) {
    for (let round = 0; round < 60 && picked.length < count; round++) {
      let progressed = false;
      for (let i = 0; i < pools.length && picked.length < count; i++) {
        const q = pools[i].find((x) => !seen.has(faculties[i] + ":" + x.id) && pred(x));
        if (q) {
          seen.add(faculties[i] + ":" + q.id);
          picked.push({ source: faculties[i], q });
          progressed = true;
        }
      }
      if (!progressed) break;
    }
  }
  take((q) => q.safety);
  // safety pass above may overfill; trim safety to 2, then fill the rest
  const safety = picked.filter((p) => p.q.safety).slice(0, 2);
  picked.length = 0; seen.clear();
  for (const p of safety) { picked.push(p); seen.add(p.source + ":" + p.q.id); }
  take(() => true);
  return picked.slice(0, count);
}

export function buildPaper(kind, code) {
  if (kind === "pathway") {
    const prog = PATHWAYS[code];
    const own = shuffle(PATHWAY_BANK[code]).slice(0, 8)
      .map((q) => ({ source: "PWY:" + code, q }));
    const fac = pickFacultyQuestions(prog.faculties, 12);
    return shuffle(own.concat(fac)); // 20 questions
  }
  const prog = TRACKS[code];
  const own = shuffle(TRACK_BANK[code]).slice(0, 6)
    .map((q) => ({ source: "TRK:" + code, q }));
  const fac = pickFacultyQuestions(prog.faculties, 6);
  return shuffle(own.concat(fac)); // 12 questions
}

export function bankFor(source) {
  if (source.startsWith("PWY:")) return PATHWAY_BANK[source.slice(4)];
  if (source.startsWith("TRK:")) return TRACK_BANK[source.slice(4)];
  return BANKS[source];
}

export async function startAssessment(kv, request, kind, code, body, extra, env) {
  const who = await requireAccount(kv, request, env);
  if (!who) return json({ error: "login_required" }, 401);
  const name = who.acct.name;
  const qlang = body && body.qlang === "vi" ? "vi" : "en";
  if (name.length < 2 || name.length > 80 || /[<>]/.test(name))
    return json({ error: "bad_name" }, 400);
  if (!body || body.honour !== true) return json({ error: "honour_required" }, 400);
  const adult = await confirmAdult(kv, who, body);
  if (!adult.ok) return json({ error: adult.error }, 403);
  // Learning gate: a pathway sitting is already gated on the constituent
  // Foundation certificates (checked in pathway/start and re-checked at
  // issue below). An open-course track requires the server-verified
  // modules of its constituent faculty pages (trackLearningComplete),
  // checked before any attempt is counted.
  if (kind === "track") {
    const learning = await trackLearningComplete(kv, who, code);
    if (!learning.ok)
      return json({ error: learning.error, missing: learning.missing }, 403);
  }
  const gate = await attemptGate(kv, kind + ":" + code, who.acct.id || who.key);
  if (!gate.ok) return json({ error: gate.error }, 429);
  const paper = buildPaper(kind, code);
  const questions = [], items = [];
  paper.forEach(function (item, i) {
    const perm = shuffle([0, 1, 2, 3]);
    const src = item.q[qlang] || item.q.en;
    const qid = "q" + (i + 1);
    items.push({ qid, source: item.source, id: item.q.id, perm });
    questions.push({ id: qid, q: src.q, options: perm.map((oi) => src.options[oi]) });
  });
  const minutes = kind === "pathway" ? 25 : 15;
  const token = randomToken();
  const deadline = Date.now() + minutes * 60000;
  await kv.put("sess:" + token, JSON.stringify(Object.assign(
    { name, qlang, kind, code, items, deadline, adultConfirmedAt: adult.confirmed_at, acctKey: who.key, acctId: who.acct.id, email: who.acct.email }, extra || {})),
    { expirationTtl: (minutes + 15) * 60 });
  return json({ token, deadline, kind, code, questions });
}

export async function submitAssessment(kv, body, env) {
  const token = String((body && body.token) || "");
  if (!/^[a-f0-9]{48}$/.test(token)) return json({ error: "bad_token" }, 400);
  const raw = await kv.get("sess:" + token);
  if (!raw) return json({ error: "session_expired" }, 410);
  await kv.delete("sess:" + token);
  const sess = JSON.parse(raw);
  if (Date.now() > sess.deadline + 60000) return json({ error: "time_expired" }, 410);
  const answers = (body && body.answers) || {};
  let correct = 0, safetyOk = 0, safetyTotal = 0;
  for (const item of sess.items) {
    const q = (bankFor(item.source) || []).find((x) => x.id === item.id);
    if (!q) continue;
    const src = q[sess.qlang] || q.en;
    const disp = answers[item.qid];
    const orig = Number.isInteger(disp) ? item.perm[disp] : -1;
    const ok = orig === src.answer;
    if (ok) correct++;
    if (q.safety) { safetyTotal++; if (ok) safetyOk++; }
  }
  const total = sess.items.length;
  const score = Math.round((correct / total) * 100);
  const passed = score >= 80 && safetyOk === safetyTotal;
  const result = { passed, score, correct, total, safetyOk, safetyTotal };
  if (passed && !(await adultConfirmed(kv, sess.acctKey)))
    return json({ error: "adult_confirmation_required" }, 403);
  if (!passed) {
    if (sess.acctKey) await recordAttempt(kv, sess.acctKey, {
      date: new Date().toISOString().slice(0, 10), kind: sess.kind,
      programme: sess.kind === "pathway" ? PATHWAYS[sess.code].name : TRACKS[sess.code].name,
      score, passed: false });
    return json(result);
  }

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const ymd = today.replace(/-/g, "");
  let record, codePrefix;
  if (sess.kind === "pathway") {
    const prog = PATHWAYS[sess.code];
    // Re-check constituents at issue time: still valid, same name.
    for (const f of prog.faculties) {
      const c = (sess.constituents || {})[f];
      const r = c ? JSON.parse((await kv.get("cert:" + c)) || "null") : null;
      if (!r || !recordUsable(r, today) || !sameName(r.name, sess.name))
        return json({ error: "constituent_not_valid", faculty: f }, 400);
    }
    const expiries = [];
    for (const f of prog.faculties) {
      const r = JSON.parse(await kv.get("cert:" + sess.constituents[f]));
      if (r.expiry) expiries.push(r.expiry);
    }
    const plus3 = new Date(now); plus3.setUTCFullYear(plus3.getUTCFullYear() + 3);
    expiries.push(plus3.toISOString().slice(0, 10));
    record = {
      name: sess.name, kind: "pathway", level: "Pathway Completion",
      score, pathway: sess.code, programme: prog.name,
      cert_title: pathwayCertTitle(sess.code), accent: prog.accent,
      constituents: sess.constituents,
      basis: "Completing the " + prog.name + " constituent Foundation certificates (" +
        prog.faculties.join(", ") + ") and passing its integrative assessment",
      date: today, expiry: expiries.sort()[0], status: "valid",
    };
    codePrefix = "LFG-" + sess.code + "-" + ymd + "-PWY-";
  } else {
    const prog = TRACKS[sess.code];
    // Re-check the track learning gate at issue time, as pathway
    // constituents are re-checked above.
    const learning = await trackLearningComplete(kv,
      { key: sess.acctKey, acct: {} }, sess.code);
    if (!learning.ok)
      return json({ error: learning.error, missing: learning.missing }, 403);
    record = {
      name: sess.name, kind: "track", level: "Open Course Completion",
      score, track: sess.code, programme: prog.name,
      cert_title: trackCertTitle(sess.code), accent: prog.accent,
      basis: "Completing the open course " + prog.track +
        " and passing its track assessment",
      date: today, expiry: null, status: "valid",
    };
    codePrefix = "LFG-" + sess.code + "-" + ymd + "-TRK-";
  }
  let code = null;
  for (let attempt = 0; attempt < 5 && !code; attempt++) {
    const candidate = codePrefix + randomCodePart(8);
    if (!(await kv.get("cert:" + candidate))) code = candidate;
  }
  if (!code) return json({ error: "code_collision" }, 500);
  if (/\btest\b|test learner|notification check/i.test(record.name || "")) {
    record.test = true; record.status = "revoked";
    record.revoked_date = record.date;
  }
  record.acct = sess.acctId || null; record.email = sess.email || null;
  await kv.put("cert:" + code, JSON.stringify(record));
  if (sess.acctKey) {
    await linkCertificate(kv, sess.acctKey, code);
    await recordAttempt(kv, sess.acctKey, {
      date: record.date, kind: record.kind, programme: record.programme,
      score, passed: true, code });
  }
  await notifyCertificateIssued(env, kv, code, record);
  result.certificate = Object.assign({ code }, record);
  return json(result);
}
