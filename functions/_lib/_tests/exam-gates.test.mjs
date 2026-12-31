// Node tests for the Academy examination gates (31/12/2026):
// Foundation prerequisite before named Practitioner/Coordinator, explicit
// adult (18+) confirmation recorded server-side, learning completion from
// account progress, blueprint-exact paper draw (exactly 6 safety), and
// the attempt gate keyed by learner account.
// Run: node --test functions/_lib/_tests/exam-gates.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

import { BANKS } from "../exam-bank.js";
import { PROG_BANKS } from "../esg-carbon-bank.js";
import { ENV_PROG_BANKS } from "../env-wave23-bank.js";
import { VN_PROG_BANKS } from "../vn-programme-bank.js";
import { NAMED_PROGRAMMES, FACULTIES, EXAM_BLUEPRINT, blueprintForLevel,
  programmeLevel, pickExamPaper, progressComplete,
  isUsableFoundationRecord, learningPathFor } from "../programmes.js";
import { attemptGate, startAssessment } from "../assessment.js";
import { emailKey, createSession, saveProgressEntry,
  linkCertificate } from "../account.js";
import { onRequestPost as examStart } from "../../api/exam/start.js";
import { onRequestPost as examSubmit } from "../../api/exam/submit.js";

const ALL_PROG_BANKS = { ...PROG_BANKS, ...ENV_PROG_BANKS, ...VN_PROG_BANKS };

function mockKv() {
  const map = new Map();
  return {
    map,
    async get(k) { return map.has(k) ? map.get(k) : null; },
    async put(k, v) { map.set(k, String(v)); },
    async delete(k) { map.delete(k); },
    async list({ prefix }) {
      return { keys: [...map.keys()].filter((k) => k.startsWith(prefix))
        .map((name) => ({ name })), list_complete: true };
    },
  };
}
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let learnerSeq = 0;
async function makeLearner(kv, { name = "Nguyen Van An" } = {}) {
  learnerSeq++;
  const email = "learner" + learnerSeq + "@example.org";
  const key = await emailKey(email);
  const acct = { id: "acct" + String(learnerSeq).padStart(12, "0"), name, email,
    lang: "en", created: "2026-12-01", certs: [], progress: {}, attempts: [],
    sessions: [], pw_set: true, pwv: 0 };
  await kv.put(key, JSON.stringify(acct));
  const token = await createSession(kv, key, acct, {});
  return { key, acct, cookie: "lfg_acct=" + token };
}
function req(cookie, body, ip) {
  return new Request("https://leadfreegeneration.org/api/exam/start", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie,
      "CF-Connecting-IP": ip || "203.0.113.9" },
    body: JSON.stringify(body),
  });
}
async function start(kv, learner, body, ip) {
  const res = await examStart({ request: req(learner.cookie, body, ip),
    env: { CERT_REGISTRY: kv } });
  return { status: res.status, json: await res.json() };
}
async function completeLearning(kv, learner, programme, faculty, prefix) {
  const path = (prefix || "") + learningPathFor(programme, faculty);
  await saveProgressEntry(kv, learner.key, path,
    { done: [0, 1, 2, 3, 4, 5], verified: [0, 1, 2, 3, 4, 5],
      practice: true, official: false, portfolio: false });
}
async function addCert(kv, learner, code, record) {
  await kv.put("cert:" + code, JSON.stringify(record));
  await linkCertificate(kv, learner.key, code);
}
function foundationRecord(learner, faculty, extra) {
  return Object.assign({ name: learner.acct.name, kind: "faculty",
    level: "Foundation", level_slug: "foundation", faculty,
    programme: FACULTIES[faculty].name, status: "valid",
    date: "2026-12-01", expiry: "2029-12-01", acct: learner.acct.id }, extra || {});
}
function sessionSafety(kv, token, bank) {
  const sess = JSON.parse(kv.map.get("sess:" + token));
  const byId = Object.fromEntries(bank.map((q) => [q.id, q]));
  return { sess, safety: sess.ids.filter((id) => byId[id].safety).length };
}
async function submitAllCorrect(kv, token, bank) {
  const sess = JSON.parse(kv.map.get("sess:" + token));
  const byId = Object.fromEntries(bank.map((q) => [q.id, q]));
  const answers = {};
  for (const id of sess.ids) {
    const src = byId[id][sess.qlang] || byId[id].en;
    answers[id] = sess.perms[id].indexOf(src.answer);
  }
  const res = await examSubmit({
    request: new Request("https://leadfreegeneration.org/api/exam/submit", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, answers }) }),
    env: { CERT_REGISTRY: kv } });
  return { status: res.status, json: await res.json() };
}

// ---------- blueprint draw ----------

test("every bank draws exactly to blueprint: total, 6 safety, module quotas", () => {
  const rand = rng(20261231);
  let draws = 0;
  const check = (label, bank, level) => {
    const bp = blueprintForLevel(level);
    for (let i = 0; i < 50; i++) {
      const paper = pickExamPaper(bank, level, rand);
      assert.ok(paper, label + " paper");
      assert.equal(paper.questions.length, bp.total, label + " total");
      assert.equal(paper.safetyCount, 6, label + " safety exactly 6");
      assert.equal(new Set(paper.questions.map((q) => q.id)).size, bp.total,
        label + " no duplicates");
      // Every bank, VNLD/ULAB included (non-safety top-up 31/12/2026:
      // VNLD module 4, ULAB modules 2+4 now hold 5 non-safety each),
      // draws the exact per-module quota.
      assert.deepEqual(paper.perModuleCounts, bp.perModule,
        label + " per-module quota");
      draws++;
    }
  };
  for (const [fac, bank] of Object.entries(BANKS)) check("FAC:" + fac, bank, "foundation");
  for (const [code] of Object.entries(NAMED_PROGRAMMES))
    check(code, ALL_PROG_BANKS[code], programmeLevel(code));
  assert.equal(EXAM_BLUEPRINT.foundation.safety, 6);
  console.log("blueprint draws verified:", draws);
});

test("pickExamPaper fails closed on a bank that cannot meet the blueprint", () => {
  const noSafety = ALL_PROG_BANKS.ESGF.filter((q) => !(q.module === 3 && q.safety));
  assert.equal(pickExamPaper(noSafety, "foundation", rng(1)), null);
  assert.equal(pickExamPaper(null, "foundation"), null);
  assert.equal(pickExamPaper([], "practitioner"), null);
});

// ---------- pure helpers ----------

test("progressComplete unions language-prefixed paths, needs all 6 verified", () => {
  const p = { "/vi/academy/programmes/esg-foundations/": { verified: [0, 1, 2] },
    "/academy/programmes/esg-foundations/": { verified: [3, 4] } };
  const r = progressComplete(p, "/academy/programmes/esg-foundations/", 6);
  assert.equal(r.complete, false);
  assert.deepEqual(r.missing, [5]);
  p["/academy/programmes/esg-foundations/"].verified.push(5);
  assert.equal(progressComplete(p, "/academy/programmes/esg-foundations/", 6).complete, true);
  assert.equal(progressComplete({}, "/academy/chd/", 6).complete, false);
  // Self-declared done without verified completes nothing.
  assert.equal(progressComplete(
    { "/academy/chd/": { done: [0, 1, 2, 3, 4, 5] } },
    "/academy/chd/", 6).complete, false);
});

test("isUsableFoundationRecord: valid same-faculty Foundation only", () => {
  const today = "2026-12-31";
  const base = { kind: "faculty", level: "Foundation", level_slug: "foundation",
    faculty: "CAR", status: "valid", expiry: "2029-01-01" };
  assert.equal(isUsableFoundationRecord(base, "CAR", today), true);
  assert.equal(isUsableFoundationRecord({ ...base, kind: "programme",
    programme_code: "GHG12" }, "CAR", today), true);
  assert.equal(isUsableFoundationRecord(base, "ESG", today), false);
  assert.equal(isUsableFoundationRecord({ ...base, status: "pending_portfolio" }, "CAR", today), false);
  assert.equal(isUsableFoundationRecord({ ...base, status: "revoked" }, "CAR", today), false);
  assert.equal(isUsableFoundationRecord({ ...base, expiry: "2026-01-01" }, "CAR", today), false);
  assert.equal(isUsableFoundationRecord({ ...base, level_slug: "practitioner",
    level: "Practitioner" }, "CAR", today), false);
  assert.equal(isUsableFoundationRecord({ kind: "pathway", status: "valid" }, "CAR", today), false);
});

// ---------- attempt gate by account ----------

test("attemptGate is keyed by account, not name or IP", async () => {
  const kv = mockKv();
  assert.deepEqual(await attemptGate(kv, "exam:ESGF", null),
    { ok: false, error: "login_required" });
  assert.equal((await attemptGate(kv, "exam:ESGF", "acctA")).ok, true);
  // Same account again immediately: too soon, whatever name/IP it uses now
  // (the gate no longer receives either).
  assert.deepEqual(await attemptGate(kv, "exam:ESGF", "acctA"),
    { ok: false, error: "attempt_too_soon_7d" });
  // A different account is unaffected.
  assert.equal((await attemptGate(kv, "exam:ESGF", "acctB")).ok, true);
  // Age acctA's record past 7 days twice more, then the 30-day cap bites.
  const key = "att:exam:ESGF:acct:acctA";
  for (let i = 0; i < 2; i++) {
    const rec = JSON.parse(kv.map.get(key));
    rec.last = Date.now() - 8 * 86400000;
    kv.map.set(key, JSON.stringify(rec));
    assert.equal((await attemptGate(kv, "exam:ESGF", "acctA")).ok, true);
  }
  const rec = JSON.parse(kv.map.get(key));
  rec.last = Date.now() - 8 * 86400000;
  kv.map.set(key, JSON.stringify(rec));
  assert.deepEqual(await attemptGate(kv, "exam:ESGF", "acctA"),
    { ok: false, error: "attempt_limit_30d" });
});

// ---------- exam/start gates ----------

test("honour alone does not open the exam: adult + learning required, failures burn no attempt", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  let r = await start(kv, learner, { faculty: "ESGF", honour: true, qlang: "en" });
  assert.equal(r.status, 403);
  assert.equal(r.json.error, "adult_confirmation_required");

  r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: false });
  assert.equal(r.status, 403);
  assert.equal(r.json.error, "adult_required");

  r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: true });
  assert.equal(r.status, 403);
  assert.equal(r.json.error, "learning_incomplete");
  assert.deepEqual(r.json.missing, [0, 1, 2, 3, 4, 5]);

  await saveProgressEntry(kv, learner.key, "/academy/programmes/esg-foundations/",
    { done: [0, 1, 2], verified: [0, 1, 2], practice: false, official: false, portfolio: false });
  r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: true });
  assert.equal(r.json.error, "learning_incomplete");
  assert.deepEqual(r.json.missing, [3, 4, 5]);

  // Complete the rest under the Vietnamese path: union across languages.
  await saveProgressEntry(kv, learner.key, "/vi/academy/programmes/esg-foundations/",
    { done: [3, 4, 5], verified: [3, 4, 5], practice: false, official: false, portfolio: false });
  r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: true });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.questions.length, 30);
  assert.equal(r.json.blueprint.safety, 6);
  assert.equal(sessionSafety(kv, r.json.token, ALL_PROG_BANKS.ESGF).safety, 6);
  // Adult confirmation is now on record server-side.
  assert.ok(kv.map.has("acctadult:" + learner.key));

  // Second sitting immediately: attempt gate (by account) refuses, even
  // from a different IP; the earlier eligibility failures burned nothing,
  // so this is attempt #1 counting, not a 30-day lockout.
  r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: true },
    "198.51.100.7");
  assert.equal(r.status, 429);
  assert.equal(r.json.error, "attempt_too_soon_7d");
});

test("named Practitioner/Coordinator require a valid same-faculty Foundation first", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await completeLearning(kv, learner, "S3VC", "CAR");
  let r = await start(kv, learner, { faculty: "S3VC", honour: true, adult: true });
  assert.equal(r.status, 403);
  assert.equal(r.json.error, "foundation_required");
  assert.equal(r.json.faculty, "CAR");

  // Foundation in the wrong faculty does not count.
  await addCert(kv, learner, "LFG-ESG-20261201-FND-ABCD2345",
    foundationRecord(learner, "ESG"));
  r = await start(kv, learner, { faculty: "S3VC", honour: true, adult: true });
  assert.equal(r.json.error, "foundation_required");

  // Expired same-faculty Foundation does not count.
  await addCert(kv, learner, "LFG-CAR-20200101-FND-ABCD2345",
    foundationRecord(learner, "CAR", { expiry: "2023-01-01" }));
  r = await start(kv, learner, { faculty: "S3VC", honour: true, adult: true });
  assert.equal(r.json.error, "foundation_required");

  // Valid same-faculty Foundation opens it: 40 questions, exactly 6 safety.
  await addCert(kv, learner, "LFG-CAR-20261201-FND-EFGH6789",
    foundationRecord(learner, "CAR"));
  r = await start(kv, learner, { faculty: "S3VC", honour: true, adult: true });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.questions.length, 40);
  assert.equal(sessionSafety(kv, r.json.token, ALL_PROG_BANKS.S3VC).safety, 6);

  // Coordinator named programme: same Foundation gate.
  const kv2 = mockKv();
  const learner2 = await makeLearner(kv2);
  await completeLearning(kv2, learner2, "NZTP", "CAR");
  r = await start(kv2, learner2, { faculty: "NZTP", honour: true, adult: true });
  assert.equal(r.json.error, "foundation_required");
  await addCert(kv2, learner2, "LFG-CAR-20261201-FND-EFGH6789",
    foundationRecord(learner2, "CAR"));
  r = await start(kv2, learner2, { faculty: "NZTP", honour: true, adult: true });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.questions.length, 40);
});

test("VNLD/ULAB deficient modules hold 5 non-safety questions each", () => {
  for (const [code, module] of [["VNLD", 4], ["ULAB", 2], ["ULAB", 4]]) {
    const non = VN_PROG_BANKS[code].filter(
      (q) => q.module === module && !q.safety);
    assert.equal(non.length, 5, code + " module " + module + " non-safety");
    for (const q of non) {
      assert.equal(q.en.options.length, 4, q.id + " en options");
      assert.equal(q.vi.options.length, 4, q.id + " vi options");
      assert.ok(q.en.why && q.vi.why, q.id + " why EN/VI");
    }
  }
  // The 9 questions added 31/12/2026 carry full EN+VI text and their
  // correct-option length rank matches len_rank in both languages.
  const added = [...VN_PROG_BANKS.VNLD, ...VN_PROG_BANKS.ULAB]
    .filter((q) => /-(61|62|63|64|65|66)$/.test(q.id) &&
      (q.id.startsWith("VNLD-6") || q.id.startsWith("ULAB-6")));
  assert.equal(added.length, 9, "9 added questions");
  for (const q of added) {
    assert.notEqual(q.en.q, q.vi.q, q.id + " real EN question");
    for (const lang of ["en", "vi"]) {
      const lens = q[lang].options.map((o) => o.length);
      const rank = [...lens].sort((a, b) => a - b)
        .indexOf(lens[q[lang].answer]);
      assert.equal(rank, q.len_rank, q.id + " " + lang + " len_rank");
      assert.ok(Math.max(...lens) / Math.min(...lens) <= 1.45,
        q.id + " " + lang + " option length spread");
    }
  }
});

test("VNLD and ULAB papers carry exactly 6 safety questions (were 8 and 10)", async () => {
  for (const code of ["VNLD", "ULAB"]) {
    const kv = mockKv();
    const learner = await makeLearner(kv);
    await completeLearning(kv, learner, code, NAMED_PROGRAMMES[code].faculty, "/vi");
    const r = await start(kv, learner,
      { faculty: code, honour: true, adult: true, qlang: "en" });
    assert.equal(r.status, 200, code + " " + JSON.stringify(r.json));
    assert.equal(r.json.questions.length, 30, code + " total");
    assert.equal(sessionSafety(kv, r.json.token, ALL_PROG_BANKS[code]).safety, 6,
      code + " safety");
    assert.equal(sessionSafety(kv, r.json.token, ALL_PROG_BANKS[code]).sess.qlang,
      "vi", code + " examined in Vietnamese");
  }
});

// ---------- exam/submit re-checks ----------

test("submit issues only with gates still satisfied", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await completeLearning(kv, learner, "ESGF", "ESG");
  const r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: true });
  assert.equal(r.status, 200);
  const s = await submitAllCorrect(kv, r.json.token, ALL_PROG_BANKS.ESGF);
  assert.equal(s.status, 200, JSON.stringify(s.json));
  assert.equal(s.json.passed, true);
  assert.equal(s.json.safetyTotal, 6);
  assert.equal(s.json.certificate.status, "valid");
});

test("submit refuses when the Foundation prerequisite was revoked mid-sitting", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await completeLearning(kv, learner, "S3VC", "CAR");
  await addCert(kv, learner, "LFG-CAR-20261201-FND-EFGH6789",
    foundationRecord(learner, "CAR"));
  const r = await start(kv, learner, { faculty: "S3VC", honour: true, adult: true });
  assert.equal(r.status, 200);
  const certsBefore = [...kv.map.keys()].filter((k) => k.startsWith("cert:")).length;
  const rec = JSON.parse(kv.map.get("cert:LFG-CAR-20261201-FND-EFGH6789"));
  rec.status = "revoked";
  kv.map.set("cert:LFG-CAR-20261201-FND-EFGH6789", JSON.stringify(rec));
  const s = await submitAllCorrect(kv, r.json.token, ALL_PROG_BANKS.S3VC);
  assert.equal(s.status, 403);
  assert.equal(s.json.error, "foundation_required");
  assert.equal([...kv.map.keys()].filter((k) => k.startsWith("cert:")).length,
    certsBefore, "no certificate minted");
});

test("submit refuses without an adult confirmation on record", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await completeLearning(kv, learner, "ESGF", "ESG");
  const r = await start(kv, learner, { faculty: "ESGF", honour: true, adult: true });
  assert.equal(r.status, 200);
  kv.map.delete("acctadult:" + learner.key);
  const s = await submitAllCorrect(kv, r.json.token, ALL_PROG_BANKS.ESGF);
  assert.equal(s.status, 403);
  assert.equal(s.json.error, "adult_confirmation_required");
});

// ---------- pathway/track assessment gates ----------

test("startAssessment: adult + track learning gate + attempt gate by account", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const mkReq = () => req(learner.cookie, {});
  let res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, "adult_confirmation_required");

  // Track learning gate: PAR needs the six server-verified CHD
  // modules; the refusal burns no attempt.
  res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, "learning_incomplete");
  await completeLearning(kv, learner, null, "CHD");

  res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 200);
  assert.equal((await res.json()).questions.length, 12);

  res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 429);
  assert.equal((await res.json()).error, "attempt_too_soon_7d");
});
