// Node attack tests (31/12/2026; v2 same day, Checker round 3 M2):
// a module tick is recorded only after the server grades that
// module's TWO lesson-check questions (separate pool, outside the
// official examination banks) both correct, submitted together on
// the token bound to the current start. Self-declared progress_save
// ticks open nothing; pre-started token stockpiles are superseded;
// a wrong joint verdict reveals neither which question nor the right
// options and starts an escalating cooldown that cannot be spent
// around with an earlier token.
// Run: node --test functions/_lib/_tests/module-check.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

import { BANKS } from "../exam-bank.js";
import { PROG_BANKS } from "../esg-carbon-bank.js";
import { ENV_PROG_BANKS } from "../env-wave23-bank.js";
import { VN_PROG_BANKS } from "../vn-programme-bank.js";
import { PATHWAY_BANK } from "../scenario-bank.js";
import { LESSON_CHECKS } from "../module-check-bank.js";
import { NAMED_PROGRAMMES, LEARNING_PATHS,
  learningPathFor, learningTargetForPath, progressComplete } from "../programmes.js";
import { buildCheckQuestions, lessonItemsFor,
  MODULE_CHECK_DAILY_CAP } from "../module-check.js";
import { sha256Hex } from "../exam-common.js";
import { startAssessment } from "../assessment.js";
import { emailKey, createSession, saveProgressEntry,
  accountProgress } from "../account.js";
import { onRequestPost as accountPost } from "../../api/account.js";
import { onRequestPost as examStart } from "../../api/exam/start.js";

function mockKv() {
  const map = new Map();
  return {
    map,
    // Shorten the nonce+version settle window so the suite stays
    // fast; one race test below restores a realistic window.
    __modchkSettleMs: 2,
    async get(k) { return map.has(k) ? map.get(k) : null; },
    async put(k, v) { map.set(k, String(v)); },
    async delete(k) { map.delete(k); },
    async list({ prefix }) {
      return { keys: [...map.keys()].filter((k) => k.startsWith(prefix))
        .map((name) => ({ name })), list_complete: true };
    },
  };
}
let seq = 0;
async function makeLearner(kv) {
  seq++;
  const email = "modchk" + seq + "@example.org";
  const key = await emailKey(email);
  const acct = { id: "acct" + String(seq).padStart(12, "0"),
    name: "Nguyen Van An", email, lang: "en", created: "2026-12-01",
    certs: [], progress: {}, attempts: [], sessions: [],
    pw_set: true, pwv: 0 };
  await kv.put(key, JSON.stringify(acct));
  const token = await createSession(kv, key, acct, {});
  return { key, acct, cookie: "lfg_acct=" + token };
}
async function call(kv, learner, body, extraEnv) {
  const res = await accountPost({
    request: new Request("https://leadfreegeneration.org/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json",
        "X-LFG-Account": "1", cookie: learner.cookie },
      body: JSON.stringify(body),
    }),
    env: Object.assign({ CERT_REGISTRY: kv }, extraEnv || {}),
  });
  return { status: res.status, json: await res.json() };
}
// The choices a learner who knows both answers would pick (test
// harness reads the server session; the browser never sees it).
function correctChoices(kv, token) {
  return JSON.parse(kv.map.get("modchk:" + token)).correct.slice();
}
async function startCheck(kv, learner, path, module, lang) {
  const s = await call(kv, learner,
    { action: "module_check_start", path, module, lang });
  assert.equal(s.status, 200, JSON.stringify(s.json));
  assert.equal(s.json.questions.length, 2);
  return s;
}
async function passModule(kv, learner, path, module, lang) {
  const s = await startCheck(kv, learner, path, module, lang);
  const a = await call(kv, learner, { action: "module_check_answer",
    token: s.json.token, choices: correctChoices(kv, s.json.token) });
  assert.deepEqual(a.json, { ok: true, correct: true });
  return a;
}
const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();

test("pool is separate: no lesson-check text exists in any exam bank", () => {
  const examTexts = new Set();
  const banks = [BANKS, PROG_BANKS, ENV_PROG_BANKS, VN_PROG_BANKS, PATHWAY_BANK];
  let examQuestions = 0;
  for (const table of banks)
    for (const bank of Object.values(table))
      for (const q of bank) {
        examQuestions++;
        for (const lang of ["en", "vi"]) {
          const x = q[lang];
          if (!x) continue;
          examTexts.add(norm(x.q));
          for (const o of x.options || []) examTexts.add(norm(o));
          if (x.why) examTexts.add(norm(x.why));
        }
      }
  let lessonTexts = 0;
  for (const [code, langs] of Object.entries(LESSON_CHECKS))
    for (const items of Object.values(langs))
      for (const item of items)
        for (const f of ["q", "a", "p"])
          if (item[f]) {
            lessonTexts++;
            assert.ok(!examTexts.has(norm(item[f])),
              code + " " + f + " overlaps exam bank: " + item[f]);
          }
  console.log("exam questions", examQuestions,
    "lesson-check texts", lessonTexts, "exact overlaps 0");
});

test("every learning path x module builds 2 lesson questions", () => {
  let pools = 0;
  for (const path of LEARNING_PATHS) {
    const target = learningTargetForPath(path);
    assert.ok(target, path);
    for (const qlang of ["en", "vi"]) {
      const items = lessonItemsFor(target, qlang);
      assert.ok(items.length >= 4, path + " " + qlang + " items");
      for (let m = 0; m <= 5; m++) {
        const qs = buildCheckQuestions(target, m, qlang);
        assert.equal(qs.length, 2, path + " module " + m);
        for (const q of qs) {
          assert.equal(q.options.length, 4);
          assert.equal(new Set(q.options).size, 4, "distinct options");
          // M4: correct option is this programme's lesson text;
          // distractors come from the wider lesson pool (topic-
          // matched), never from an examination bank.
          const poolTexts = new Set(items.flatMap((i) => [i.a, i.p]));
          assert.ok(poolTexts.has(q.options[q.correct]),
            q.options[q.correct]);
        }
        if (m < items.length) {
          // Module-specific: correct options are this module's own
          // Self-check answer and Try-this task.
          const correctTexts = qs.map((q) => q.options[q.correct]).sort();
          assert.deepEqual(correctTexts, [items[m].a, items[m].p].sort(),
            path + " " + qlang + " module " + m);
        }
        pools++;
      }
    }
  }
  console.log("module-check pools verified:", pools,
    "(", LEARNING_PATHS.length, "paths x 6 modules x 2 languages )");
  assert.equal(learningTargetForPath("/academy/catalog/"), null);
  assert.equal(learningTargetForPath("/academy/programmes/invented/"), null);
  // A faculty without its own exam bank still checks its OWN lessons,
  // never a named programme's bank (v1 pooled programme banks).
  const esg = lessonItemsFor(learningTargetForPath("/academy/esg/"), "en");
  assert.equal(esg, LESSON_CHECKS.ESG.en);
});

test("ATTACK: self-declared done[0..5] + verified[0..5] opens nothing", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const r = await call(kv, learner, { action: "progress_save", progress: {
    [path]: { done: [0, 1, 2, 3, 4, 5], verified: [0, 1, 2, 3, 4, 5],
      practice: true, official: true },
    ["/vi" + path]: { done: [0, 1, 2, 3, 4, 5] },
  } });
  assert.equal(r.status, 200);
  assert.equal(r.json.unverified_dropped, 12);
  assert.deepEqual(r.json.progress[path].verified, []);
  assert.deepEqual(r.json.progress[path].done, []);
  assert.equal(r.json.progress[path].practice, true); // flags still sync
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.equal(progressComplete(stored, path, 6).complete, false);
  const res = await examStart({
    request: new Request("https://leadfreegeneration.org/api/exam/start", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: learner.cookie },
      body: JSON.stringify({ faculty: "ESGF", honour: true, adult: true }),
    }),
    env: { CERT_REGISTRY: kv },
  });
  assert.equal(res.status, 403);
  assert.equal((await res.json()).error, "learning_incomplete");
});

test("ATTACK: legacy stored done without verified completes nothing", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor(null, "CHD");
  await saveProgressEntry(kv, learner.key, path,
    { done: [0, 1, 2, 3, 4, 5], practice: false, official: false, portfolio: false });
  let stored = await accountProgress(kv, learner.key, learner.acct);
  assert.equal(progressComplete(stored, path, 6).complete, false);
  const r = await call(kv, learner, { action: "progress_save",
    progress: { [path]: { done: [], practice: true } } });
  assert.deepEqual(r.json.progress[path].done, []);
  stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(stored[path].done, []);
  assert.deepEqual(stored[path].verified, []);
});

test("start payload is minimal: token + 2 questions, nothing else", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const s = await startCheck(kv, learner, learningPathFor("ESGF", null), 2, "en");
  assert.deepEqual(Object.keys(s.json).sort(), ["ok", "questions", "token"]);
  assert.match(s.json.token, /^[a-f0-9]{48}$/);
  for (const q of s.json.questions) {
    assert.deepEqual(Object.keys(q).sort(), ["options", "question"]);
    assert.equal(q.options.length, 4);
    assert.ok(q.question.length > 0);
  }
  // Stems are the module's lesson Self-check / Try-this, in some order.
  const item = LESSON_CHECKS.ESGF.en[2];
  const stems = s.json.questions.map((q) => q.question);
  assert.ok(stems.includes(item.q));
  assert.ok(stems.some((x) => x.includes(item.t)));
});

test("one of two wrong = joint wrong, no per-question oracle", async () => {
  const kv = mockKv();
  const path = learningPathFor(null, "CHD");
  const verdicts = [];
  for (const wrongAt of [0, 1]) {
    const learner = await makeLearner(kv);
    const s = await startCheck(kv, learner, path, 0, "en");
    const choices = correctChoices(kv, s.json.token);
    choices[wrongAt] = (choices[wrongAt] + 1) % 4;
    const a = await call(kv, learner, { action: "module_check_answer",
      token: s.json.token, choices });
    assert.equal(a.status, 200);
    verdicts.push(a.json);
    const stored = await accountProgress(kv, learner.key, learner.acct);
    assert.equal(progressComplete(stored, path, 6).complete, false);
    // Token is single-use even after a wrong answer.
    const reuse = await call(kv, learner, { action: "module_check_answer",
      token: s.json.token, choices: [0, 0] });
    assert.equal(reuse.status, 410);
    // Immediate retry for the same module is cooled down.
    const again = await call(kv, learner,
      { action: "module_check_start", path, module: 0 });
    assert.equal(again.status, 429);
    assert.equal(again.json.error, "module_check_cooldown");
    // A different module is not blocked by that cooldown.
    const other = await call(kv, learner,
      { action: "module_check_start", path, module: 1 });
    assert.equal(other.status, 200);
  }
  // Identical verdict whichever question was wrong: no oracle.
  assert.deepEqual(verdicts[0], { ok: true, correct: false, retry_after: 30 });
  assert.deepEqual(verdicts[1], verdicts[0]);
});

test("ATTACK: partial / singular answers grade nothing, burn nothing", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor(null, "CHD");
  const s = await startCheck(kv, learner, path, 3, "en");
  const right = correctChoices(kv, s.json.token);
  for (const body of [
    { action: "module_check_answer", token: s.json.token, choice: right[0] },
    { action: "module_check_answer", token: s.json.token, choices: [right[0]] },
    { action: "module_check_answer", token: s.json.token, choices: [right[0], right[1], 0] },
    { action: "module_check_answer", token: s.json.token, choices: [right[0], 9] },
  ]) {
    const r = await call(kv, learner, body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.equal(r.json.error, "bad_choices");
    assert.equal(r.json.correct, undefined);
  }
  // The start is still spendable with both answers together.
  const a = await call(kv, learner, { action: "module_check_answer",
    token: s.json.token, choices: right });
  assert.deepEqual(a.json, { ok: true, correct: true });
});

test("ATTACK: pre-started stockpile is superseded; cooldown cannot be spent around", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  // Pre-start three tokens for the same module before answering any.
  const starts = [];
  for (let i = 0; i < 3; i++)
    starts.push(await startCheck(kv, learner, path, 0, "en"));
  const [first, second, third] = starts;
  // Only the latest start is alive; earlier tokens are dead even with
  // both answers correct.
  for (const dead of [first, second]) {
    const r = await call(kv, learner, { action: "module_check_answer",
      token: dead.json.token, choices: [0, 0] });
    assert.equal(r.status, 410, JSON.stringify(r.json));
  }
  // Spend the live token wrong: cooldown starts, no stockpile remains.
  const wrong = correctChoices(kv, third.json.token);
  wrong[0] = (wrong[0] + 1) % 4;
  const a = await call(kv, learner, { action: "module_check_answer",
    token: third.json.token, choices: wrong });
  assert.deepEqual(a.json, { ok: true, correct: false, retry_after: 30 });
  const blocked = await call(kv, learner,
    { action: "module_check_start", path, module: 0 });
  assert.equal(blocked.status, 429);
  // Escalation: after the cooldown lapses (test moves the stored
  // deadline into the past), the next wrong answer doubles the wait.
  const stateName = [...kv.map.keys()].find((k) => k.startsWith("modchkstate:"));
  const st = JSON.parse(kv.map.get(stateName));
  assert.equal(st.fails, 1);
  await kv.put(stateName, JSON.stringify(
    { ...st, coolUntil: Date.now() - 1000 }));
  const s2 = await startCheck(kv, learner, path, 0, "en");
  const wrong2 = correctChoices(kv, s2.json.token);
  wrong2[1] = (wrong2[1] + 1) % 4;
  const a2 = await call(kv, learner, { action: "module_check_answer",
    token: s2.json.token, choices: wrong2 });
  assert.deepEqual(a2.json, { ok: true, correct: false, retry_after: 60 });
});

test("ATTACK: token issued before a cooldown cannot be spent inside it", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor(null, "CHD");
  const s = await startCheck(kv, learner, path, 2, "en");
  const right = correctChoices(kv, s.json.token);
  // Simulate a racing tab's wrong answer landing first: a cooldown
  // record appears while this token is outstanding.
  const stateName = [...kv.map.keys()].find((k) => k.startsWith("modchkstate:"));
  const st = JSON.parse(kv.map.get(stateName));
  await kv.put(stateName, JSON.stringify({ ...st,
    version: st.version + 1, nonce: "racing-tab",
    coolUntil: Date.now() + 30000, fails: 1 }));
  const a = await call(kv, learner, { action: "module_check_answer",
    token: s.json.token, choices: right });
  assert.equal(a.status, 429);
  assert.equal(a.json.error, "module_check_cooldown");
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(progressComplete(stored, path, 6).done, []);
});

test("ATTACK: blind guessing passes at most ~1-in-16, never reliably", async () => {
  const kv = mockKv();
  const path = learningPathFor("ESGF", null);
  let passes = 0;
  const attempts = 160;
  for (let i = 0; i < attempts; i++) {
    const learner = await makeLearner(kv); // fresh account: no cooldown carry-over
    const s = await startCheck(kv, learner, path, 0, "en");
    const a = await call(kv, learner, { action: "module_check_answer",
      token: s.json.token,
      choices: [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)] });
    if (a.json.correct) passes++;
  }
  console.log("blind-guess passes", passes, "/", attempts,
    "(expected ~", attempts / 16, "at 1-in-16; daily cap per account",
    MODULE_CHECK_DAILY_CAP, "+ escalating cooldown)");
  // Mean 10, sd ~3.1: 24 is >4 sd above the 1-in-16 rate. A 1-in-4
  // single-question check would average 40 and fail this bound.
  assert.ok(passes <= 24, "guessing rate too high: " + passes);
});

test("both correct records the tick; another account cannot spend the token", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const other = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const s = await startCheck(kv, learner, "/vi" + path, 4, "vi");
  const stolen = await call(kv, other, { action: "module_check_answer",
    token: s.json.token, choices: correctChoices(kv, s.json.token) });
  assert.equal(stolen.status, 403);
  assert.equal(stolen.json.error, "module_check_not_yours");
  // Round 5 minor fixed: the attempt does NOT burn the owner's
  // token; the owner answers with the same token and passes.
  const own = await call(kv, learner, { action: "module_check_answer",
token: s.json.token, choices: correctChoices(kv, s.json.token) });
  assert.deepEqual(own.json, { ok: true, correct: true });
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(progressComplete(stored, path, 6).done, [4]);
  const otherStored = await accountProgress(kv, other.key, other.acct);
  assert.deepEqual(progressComplete(otherStored, path, 6).done, []);
  // Already recorded: start issues no question and no token.
  const again = await call(kv, learner,
    { action: "module_check_start", path, module: 4 });
  assert.deepEqual(again.json, { ok: true, already_recorded: true });
});

test("six passed module checks open the examination; five do not", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  for (let m = 0; m <= 4; m++) await passModule(kv, learner, path, m, "en");
  const startExam = () => examStart({
    request: new Request("https://leadfreegeneration.org/api/exam/start", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: learner.cookie },
      body: JSON.stringify({ faculty: "ESGF", honour: true, adult: true }),
    }),
    env: { CERT_REGISTRY: kv },
  });
  let res = await startExam();
  assert.equal(res.status, 403);
  assert.deepEqual((await res.json()).missing, [5]);
  await passModule(kv, learner, path, 5, "en");
  res = await startExam();
  assert.equal(res.status, 200);
  assert.equal((await res.json()).questions.length, 30);
});

test("VN country programme check is Vietnamese lesson material", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const s = await startCheck(kv, learner,
    "/vi" + learningPathFor("VNLD", null), 0, "en");
  const item = LESSON_CHECKS.VNLD.vi[0];
  const stems = s.json.questions.map((q) => q.question);
  assert.ok(stems.every((x) => x.includes(item.t)), stems.join(" | "));
  const a = await call(kv, learner, { action: "module_check_answer",
    token: s.json.token, choices: correctChoices(kv, s.json.token) });
  assert.deepEqual(a.json, { ok: true, correct: true });
});

test("pathway modules 5-6 draw from two different pathway lessons", async () => {
  const target = learningTargetForPath("/academy/pathways/lead-safe-schools/");
  for (const m of [4, 5]) {
    const qs = buildCheckQuestions(target, m, "en");
    assert.equal(qs.length, 2);
    const items = LESSON_CHECKS.LSS.en;
    const correctTexts = qs.map((q) => q.options[q.correct]);
    const owners = correctTexts.map((text) =>
      items.findIndex((i) => i.a === text || i.p === text));
    assert.ok(owners.every((o) => o >= 0));
    assert.notEqual(owners[0], owners[1]);
  }
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await passModule(kv, learner, "/academy/pathways/lead-safe-schools/", 5, "en");
});

test("bad path / module / signed-out are refused", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  for (const body of [
    { action: "module_check_start", path: "/academy/catalog/", module: 0 },
    { action: "module_check_start", path: "/academy/chd/", module: 6 },
    { action: "module_check_start", path: "/academy/chd/", module: -1 },
    { action: "module_check_start", path: "/academy/chd/", module: "0" },
    { action: "module_check_answer", token: "zz", choices: [0, 0] },
    { action: "module_check_answer", token: "a".repeat(48), choices: [0, 9] },
  ]) {
    const r = await call(kv, learner, body);
    assert.ok(r.status >= 400, JSON.stringify(body) + " -> " + r.status);
  }
  const anon = await call(kv, { cookie: "" },
    { action: "module_check_start", path: "/academy/chd/", module: 0 });
  assert.equal(anon.status, 401);
});

test("track assessment has a learning-completion gate", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const mkReq = () => new Request("https://leadfreegeneration.org/api/academy/track/start", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: learner.cookie },
    body: "{}",
  });
  let res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 403);
  let j = await res.json();
  assert.equal(j.error, "learning_incomplete");
  assert.deepEqual(j.missing, [{ path: "/academy/chd/", missing: [0, 1, 2, 3, 4, 5] }]);
  await call(kv, learner, { action: "progress_save", progress: {
    "/academy/chd/": { done: [0, 1, 2, 3, 4, 5], verified: [0, 1, 2, 3, 4, 5] } } });
  res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 403);
  for (let m = 0; m <= 5; m++)
    await passModule(kv, learner, "/academy/chd/", m, "en");
  res = await startAssessment(kv, mkReq(), "track", "PAR",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 200, JSON.stringify(await res.clone().json()));
  assert.equal((await res.json()).questions.length, 12);
  const kv2 = mockKv();
  const learner2 = await makeLearner(kv2);
  for (let m = 0; m <= 5; m++)
    await passModule(kv2, learner2, "/academy/chd/", m, "en");
  const mkReq2 = () => new Request("https://leadfreegeneration.org/x", {
    method: "POST", headers: { cookie: learner2.cookie }, body: "{}" });
  res = await startAssessment(kv2, mkReq2(), "track", "JOU",
    { honour: true, adult: true, qlang: "en" }, {}, {});
  assert.equal(res.status, 403);
  j = await res.json();
  assert.deepEqual(j.missing, [{ path: "/academy/res/", missing: [0, 1, 2, 3, 4, 5] }]);
});

// ---- BLOCKER B2: concurrent races (nonce+version, fail-closed) ----
// v2 get-then-delete let all 16 concurrent answers grade. Now the
// token spend, the cooldown/fails update, the start supersede and
// the daily cap all serialize through verified nonce+version
// transitions: exactly one winner, losers refused ungraded.

function stateRecord(kv) {
  const name = [...kv.map.keys()].find((k) => k.startsWith("modchkstate:"));
  return name ? JSON.parse(kv.map.get(name)) : null;
}

test("RACE B2: 16 concurrent correct answers, exactly one grades", async () => {
  const kv = mockKv();
  kv.__modchkSettleMs = 50; // realistic settle window, not the fast hook
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const s = await startCheck(kv, learner, path, 0, "en");
  const right = correctChoices(kv, s.json.token);
  const results = await Promise.all(Array.from({ length: 16 }, () =>
    call(kv, learner, { action: "module_check_answer",
      token: s.json.token, choices: right })));
  const graded = results.filter((r) => r.json.correct === true);
  const refused = results.filter((r) => r.status === 410);
  console.log("16 concurrent correct answers: graded", graded.length,
    "refused", refused.length);
  assert.equal(graded.length, 1, JSON.stringify(results.map((r) => r.json)));
  assert.equal(refused.length, 15);
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(progressComplete(stored, path, 6).done, [0]);
  const st = stateRecord(kv);
  assert.equal(st.active, null);
  assert.equal(st.claim, null);
});

test("RACE B2: 16 concurrent wrong answers, one verdict, fails moves once", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const s = await startCheck(kv, learner, path, 1, "en");
  const wrong = correctChoices(kv, s.json.token);
  wrong[0] = (wrong[0] + 1) % 4;
  const results = await Promise.all(Array.from({ length: 16 }, () =>
    call(kv, learner, { action: "module_check_answer",
      token: s.json.token, choices: wrong })));
  const verdicts = results.filter((r) => r.json.correct === false);
  console.log("16 concurrent wrong answers: verdicts", verdicts.length,
    "refused", results.filter((r) => r.status === 410).length);
  assert.equal(verdicts.length, 1, JSON.stringify(results.map((r) => r.json)));
  assert.deepEqual(verdicts[0].json,
    { ok: true, correct: false, retry_after: 30 });
  assert.equal(results.filter((r) => r.status === 410).length, 15);
  const st = stateRecord(kv);
  assert.equal(st.fails, 1); // not 16, not lost
  assert.ok(st.coolUntil > Date.now());
  assert.equal(st.claim, null);
  const blocked = await call(kv, learner,
    { action: "module_check_start", path, module: 1 });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.json.error, "module_check_cooldown");
});

test("RACE B2: 16 concurrent starts leave exactly one active token", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const results = await Promise.all(Array.from({ length: 16 }, () =>
    call(kv, learner, { action: "module_check_start", path, module: 2, lang: "en" })));
  const issued = results.filter((r) => r.status === 200 && r.json.token);
  console.log("16 concurrent starts: issued", issued.length,
    "refused", results.length - issued.length);
  assert.ok(issued.length >= 1);
  for (const r of results)
    if (r.status !== 200) assert.equal(r.status, 429, JSON.stringify(r.json));
  const st = stateRecord(kv);
  assert.ok(issued.some((r) => r.json.token === st.active),
    "active token is one of the issued tokens");
  // Every non-active issued token is dead; the active one grades.
  for (const r of issued) {
    if (r.json.token === st.active) continue;
    const a = await call(kv, learner, { action: "module_check_answer",
      token: r.json.token, choices: [0, 0] });
    assert.equal(a.status, 410, JSON.stringify(a.json));
  }
  const a = await call(kv, learner, { action: "module_check_answer",
    token: st.active, choices: correctChoices(kv, st.active) });
  assert.deepEqual(a.json, { ok: true, correct: true });
});

test("RACE B2: daily start cap admits at most the limit under concurrency", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const day = new Date().toISOString().slice(0, 10);
  const h = (await sha256Hex(learner.key)).slice(0, 32);
  const capKey = "rate:modchk-start:" + day + ":" + h;
  await kv.put(capKey, String(MODULE_CHECK_DAILY_CAP - 1)); // legacy bare number
  const combos = [];
  for (const path of LEARNING_PATHS.slice(0, 4))
    for (let m = 0; m < 4; m++) combos.push([path, m]);
  const results = await Promise.all(combos.map(([path, module]) =>
    call(kv, learner, { action: "module_check_start", path, module, lang: "en" })));
  const admitted = results.filter((r) => r.status === 200);
  const limited = results.filter((r) => r.json.error === "rate_limited");
  console.log("cap race at limit-1: admitted", admitted.length,
    "rate_limited", limited.length);
  assert.equal(admitted.length, 1, JSON.stringify(results.map((r) => r.json)));
  assert.equal(limited.length, 15);
  assert.equal(JSON.parse(kv.map.get(capKey)).n, MODULE_CHECK_DAILY_CAP);
});

test("RACE B2: daily answer cap grades at most the limit under concurrency", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const starts = [];
  for (let m = 0; m < 6; m++) starts.push(await startCheck(kv, learner, path, m, "en"));
  const day = new Date().toISOString().slice(0, 10);
  const h = (await sha256Hex(learner.key)).slice(0, 32);
  await kv.put("rate:modchk-answer:" + day + ":" + h,
    String(MODULE_CHECK_DAILY_CAP - 1));
  const results = await Promise.all(starts.map((s) =>
    call(kv, learner, { action: "module_check_answer",
      token: s.json.token, choices: correctChoices(kv, s.json.token) })));
  const graded = results.filter((r) => r.json.correct === true);
  console.log("answer cap race at limit-1: graded", graded.length,
    "rate_limited", results.filter((r) => r.json.error === "rate_limited").length);
  assert.equal(graded.length, 1, JSON.stringify(results.map((r) => r.json)));
  assert.equal(results.filter((r) => r.json.error === "rate_limited").length, 5);
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.equal(progressComplete(stored, path, 6).done.length, 1);
});

test("RACE B2: concurrent correct answers for 6 modules keep all 6 ticks", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const starts = [];
  for (let m = 0; m < 6; m++) starts.push(await startCheck(kv, learner, path, m, "en"));
  const results = await Promise.all(starts.map((s) =>
    call(kv, learner, { action: "module_check_answer",
      token: s.json.token, choices: correctChoices(kv, s.json.token) })));
  assert.ok(results.every((r) => r.json.correct === true),
    JSON.stringify(results.map((r) => r.json)));
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(progressComplete(stored, path, 6).done, [0, 1, 2, 3, 4, 5]);
});

test("in-flight grading claim blocks start; expired claim does not", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  await startCheck(kv, learner, path, 3, "en");
  const name = [...kv.map.keys()].find((k) => k.startsWith("modchkstate:"));
  const st = JSON.parse(kv.map.get(name));
  await kv.put(name, JSON.stringify({ ...st, active: null,
    claim: { token: st.active, nonce: "grading", at: Date.now() } }));
  const blocked = await call(kv, learner,
    { action: "module_check_start", path, module: 3 });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.json.error, "module_check_cooldown");
  await kv.put(name, JSON.stringify({ ...st, active: null,
    claim: { token: st.active, nonce: "crashed", at: Date.now() - 60000 } }));
  const ok = await call(kv, learner,
    { action: "module_check_start", path, module: 3, lang: "en" });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
});

test("legacy v2 active/cooldown keys migrate into the state record", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor("ESGF", null);
  const h = (await sha256Hex(path)).slice(0, 24);
  const token = "a".repeat(48);
  await kv.put("modchk:" + token, JSON.stringify({
    v: 2, acctKey: learner.key, path, module: 0, correct: [1, 2],
    exp: Date.now() + 600000 }));
  await kv.put("modchkactive:" + learner.key + ":" + h + ":0", token);
  const a = await call(kv, learner, { action: "module_check_answer",
    token, choices: [1, 2] });
  assert.deepEqual(a.json, { ok: true, correct: true });
  assert.ok(![...kv.map.keys()].some((k) => k.startsWith("modchkactive:")));
  assert.ok(stateRecord(kv));
  // Legacy cooldown with no state record still blocks a start.
  const kv2 = mockKv();
  const learner2 = await makeLearner(kv2);
  await kv2.put("modchkcool:" + learner2.key + ":" + h + ":1",
    JSON.stringify({ until: Date.now() + 30000, fails: 1 }));
  const blocked = await call(kv2, learner2,
    { action: "module_check_start", path, module: 1 });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.json.error, "module_check_cooldown");
});

// --- Checker round 5 B2: atomic lock under KV eventual consistency ---
import { ModchkLock } from "../../../workers/modchk-lock/src/index.js";

function mockLockNamespace() {
  const instances = new Map();
  return {
    idFromName(name) { return name; },
    get(id) {
      if (!instances.has(id)) {
        const store = new Map();
        let chain = Promise.resolve();
        const state = {
          storage: {
            async get(k) { return store.get(k); },
            async put(k, v) { store.set(k, v); },
            async delete(k) { store.delete(k); },
            async list({ prefix }) {
              return new Map([...store].filter(([k]) => k.startsWith(prefix)));
            },
            async setAlarm() {},
          },
          blockConcurrencyWhile(fn) {
            const run = chain.then(fn, fn);
            chain = run.then(() => {}, () => {});
            return run;
          },
        };
        instances.set(id, new ModchkLock(state));
      }
      const inst = instances.get(id);
      return { fetch: (url, init) => inst.fetch(new Request(url, init)) };
    },
  };
}

function laggedKv(base, lagMs) {
  // Writes become visible lagMs later (cross-location KV model).
  return {
    map: base.map,
    __modchkSettleMs: 2,
    async get(k) { return base.get(k); },
    async put(k, v) {
      setTimeout(() => { base.map.set(k, String(v)); }, lagMs);
    },
    async delete(k) { setTimeout(() => base.map.delete(k), lagMs); },
    list: (o) => base.list(o),
  };
}

test("B2 lock: 16 concurrent answers on lagged KV grade exactly once", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = "/academy/chd/";
  const lock = mockLockNamespace();
  const env = { MODCHK_LOCK: lock };
  const s = await call(kv, learner,
    { action: "module_check_start", path, module: 0, lang: "en" }, env);
  assert.equal(s.status, 200, JSON.stringify(s.json));
  const lag = laggedKv(kv, 250);
  const combos = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) combos.push([a, b]);
  const results = await Promise.all(combos.map((choices) =>
    call(lag, learner, { action: "module_check_answer",
      token: s.json.token, choices }, env)));
  const graded = results.filter((r) => r.json && r.json.ok === true);
  assert.equal(graded.length, 1,
    "exactly one answer graded, got " + JSON.stringify(results.map((r) => r.json)));
});

test("B2 lock: daily cap holds under 72 concurrent starts on lagged KV", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const lock = mockLockNamespace();
  const env = { MODCHK_LOCK: lock };
  const lag = laggedKv(kv, 250);
  const paths = ["CHD", "EDU", "BAT", "WST", "GIS", "RES"]
    .map((c) => "/academy/" + c.toLowerCase() + "/");
  const jobs = [];
  for (let i = 0; i < 72; i++)
    jobs.push(call(lag, learner, { action: "module_check_start",
      path: paths[i % paths.length], module: i % 6, lang: "en" }, env));
  const results = await Promise.all(jobs);
  const issued = results.filter((r) => r.json && r.json.token).length;
  const capped = results.filter((r) => r.json &&
    r.json.error === "rate_limited").length;
  assert.ok(issued <= MODULE_CHECK_DAILY_CAP,
    "issued " + issued + " exceeds cap " + MODULE_CHECK_DAILY_CAP);
  assert.ok(capped >= 72 - MODULE_CHECK_DAILY_CAP,
    "expected rate_limited for the overflow, got " + capped);
});

test("B2 lock: CAS baseline resets only after KV state TTL expiry", async () => {
  // Checker round 6 MAJOR-2: KV state TTL is 24h, the DO CAS record
  // never expires; without a reset a returning learner conflicts
  // forever. Reset must still refuse a fresh second contender.
  const store = new Map();
  let chain = Promise.resolve();
  const state = {
    storage: {
      async get(k) { return store.get(k); },
      async put(k, v) { store.set(k, v); },
      async delete(k) { store.delete(k); },
      async list({ prefix }) {
        return new Map([...store].filter(([k]) => k.startsWith(prefix)));
      },
      async setAlarm() {},
    },
    blockConcurrencyWhile(fn) {
      const run = chain.then(fn, fn);
      chain = run.then(() => {}, () => {});
      return run;
    },
  };
  const lock = new ModchkLock(state);
  const cas = async (expectedVersion, expectedNonce, nextNonce) => {
    const r = await lock.fetch(new Request("https://lock/cas", {
      method: "POST",
      body: JSON.stringify({ op: "cas", key: "k1", expectedVersion,
        expectedNonce, nextVersion: expectedVersion + 1, nextNonce }),
    }));
    return r.json();
  };
  assert.equal((await cas(0, "", "n1")).ok, true, "first transition");
  assert.equal((await cas(1, "n1", "n2")).ok, true, "second transition");
  // Immediate reset attempt (KV record still alive): conflict.
  assert.equal((await cas(0, "", "nx")).conflict, true,
    "fresh reset contender must conflict");
  // KV record expires (>24h): backdate the CAS record, reset wins.
  const rec = store.get("cas:k1");
  store.set("cas:k1", { ...rec, updatedAt: Date.now() - 86401 * 1000 });
  assert.equal((await cas(0, "", "n3")).ok, true,
    "reset after KV expiry must succeed");
  // A second reset contender right after still conflicts.
  assert.equal((await cas(0, "", "ny")).conflict, true,
    "second reset contender must conflict");
  assert.equal((await cas(1, "n3", "n4")).ok, true,
    "transitions continue from the reset baseline");
});

test("M4: keyword-overlap attack on module-check stays near random", () => {
  const stop = new Set(("the a an and or of to in for on with is are be " +
    "which what how why when your you this that from as at by it its do " +
    "does can should một các của và là cho trong khi nào gì được có " +
    "không với để từ này đó bạn hãy").split(" "));
  const toks = (s) => new Set(String(s).toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w)));
  let hit = 0, tot = 0;
  for (const code of Object.keys(LESSON_CHECKS)) {
    const target = learningTargetForPath(learningPathFor(code, null)) ||
      { code };
    for (const lang of ["en", "vi"]) {
      const items = lessonItemsFor(target, lang);
      if (!items.length) continue;
      for (let m = 0; m < 6; m++) {
        const qs = buildCheckQuestions(target, m, lang);
        if (!qs) continue;
        for (const q of qs) {
          const stem = toks(q.question);
          const scores = q.options.map((o) => {
            let n = 0;
            for (const t of stem) if (toks(o).has(t)) n++;
            return n;
          });
          const best = Math.max(...scores);
          const winners = scores.filter((x) => x === best).length;
          hit += scores[q.correct] === best ? 1 / winners : 0;
          tot++;
        }
      }
    }
  }
  const rate = hit / tot;
  console.log("module-check keyword attack", (rate * 100).toFixed(1) + "%", "n=" + tot);
  assert.ok(rate < 0.38, "keyword attack too strong: " + rate);
});
