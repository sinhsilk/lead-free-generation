// End-of-module lesson check, graded on the server (31/12/2026;
// v2 same day, Checker round 3 M2; v3 same day, BLOCKER B2 race).
//
// Why: progress_save used to accept a self-declared done[0..5] for any
// valid programme path, so the learning-completion gate in front of
// the official examination opened with no evidence of learning. The
// only writer of a verified module tick is this check. v1 drew ONE
// question from the official examination bank: repeated starts
// harvested real exam questions, the verdict was an answer oracle for
// them, one 4-option question is a 1-in-4 guess, and tokens could be
// pre-started in bulk to spend during the post-wrong cooldown. v2:
//   * SEPARATE pool (module-check-bank.js, generated from the lesson
//     pages' own Self-check / Try-this blocks, per programme/module).
//     No examination bank is imported here; harvesting this pool
//     reveals only material already public on the lesson page.
//   * TWO questions per module (the module's Self-check and its
//     Try-this task, distractors from the same programme's other
//     modules), answered together; BOTH must be correct to tick.
//     Blind guessing is 1-in-16 per attempt, before cooldowns.
//   * The token is bound to its start: one active start per
//     account+path+module. A new start supersedes (deletes) the
//     previous token, so pre-starting a stockpile is impossible;
//     the answer must spend the currently active token, once.
//   * Wrong answer: joint verdict only -- never which question was
//     wrong, never the correct options -- and an escalating cooldown
//     for that module (30s doubling per consecutive failure, cap
//     15 min), re-checked at answer time as well as start time, so
//     no token issued earlier can be spent inside a cooldown.
//   * Minimal payloads (no surplus oracle): start returns only the
//     token and the two questions; answer returns only the joint
//     verdict (+ retry_after). A module already recorded returns
//     already_recorded with no question at all.
// Daily caps per account bound total starts/answers. This is evidence
// of engagement with the lesson, not a second examination: the
// server-graded official examination remains the certification step.
//
// v3 (B2): v2 did get-then-delete on KV for the token, the active
// pointer, the cooldown and the daily counter, none of it atomic:
// 16 concurrent answers carrying the same token all read the session
// before any delete landed and ALL were graded (likewise the
// cooldown fails counter and the daily cap lost updates). The
// current architecture is Pages Functions + KV only -- no Durable
// Object / D1 binding exists in this repo and adding one needs a
// separately deployed Worker plus dashboard binding, outside this
// change -- so every state change now goes through ONE versioned
// state record per account+path+module (active token + cooldown +
// fails + in-flight claim together, never separate keys racing each
// other) using a nonce+version claim protocol, fail-closed:
//   1. read state {version, nonce, ...}; decide the next state;
//   2. re-read and confirm version+nonce unchanged (a concurrent
//      transition aborts this attempt before it writes anything);
//   3. write version+1 carrying a fresh random nonce of mine;
//   4. settle briefly, re-read, and proceed ONLY if the record
//      still carries my nonce at my version. Any other outcome --
//      overwritten, stale, unreadable -- means I lost the race:
//      an answer is refused ungraded (410), a start retries a
//      bounded number of times and then refuses (429), the daily
//      cap counter retries and then refuses. Nothing grades,
//      issues or counts on an unverified write.
// The answer claim is written BEFORE grading and held in the state
// record while grading, so a concurrent start cannot slip a fresh
// token in between the verdict and the cooldown write; the claim
// expires after MODULE_CHECK_CLAIM_TTL seconds so a crashed answer
// cannot lock the module forever (its token stays spent). The daily
// cap uses the same protocol on its counter record. Honest limit:
// KV is eventually consistent across locations, so a contender in a
// far location whose stale read and write both land after the
// winner's settle window is narrowed to that propagation window,
// not mathematically eliminated; only a Durable Object (single-
// threaded per module) removes it entirely, and this protocol is
// the fail-closed stand-in until such a binding exists. Within a
// location (the realistic same-client race) exactly one of N
// concurrent answers grades, exactly one start stays active, the
// fails counter moves once per graded wrong answer, and the cap
// admits at most its limit -- all covered by concurrent tests.
//
// Pathways carry 4 lesson notes for 6 ticks: modules 1-4 check their
// own lesson; modules 5-6 draw the two questions from two different
// pathway lessons. Question language: Vietnamese for a /vi path, a
// lang:"vi" country programme, or an explicit lang:"vi"; English
// otherwise (the lesson pool carries EN/VI, like the examination).
import { LESSON_CHECKS } from "./module-check-bank.js";
import { json, shuffle, randomToken, sha256Hex } from "./exam-common.js";
import { NAMED_PROGRAMMES, learningTargetForPath, stripLangPrefix,
  verifiedIndexes, MODULE_INDEX_MAX } from "./programmes.js";
import { accountProgress, saveProgressEntry } from "./account.js";

export const MODULE_CHECK_TTL = 600;         // seconds to answer
export const MODULE_CHECK_COOLDOWN = 30;     // base seconds after a wrong answer
export const MODULE_CHECK_COOLDOWN_MAX = 900;
export const MODULE_CHECK_DAILY_CAP = 60;    // starts and answers, per account
export const MODULE_CHECK_QUESTIONS = 2;     // both must be correct
export const MODULE_CHECK_CLAIM_TTL = 30;    // seconds an answer claim locks starts
export const MODULE_CHECK_SETTLE_MS = 150;   // nonce verify settle window

const STATE_TTL = 86400; // state record outlives cooldown + fails memory

function err(code, status, extra) {
  return json(Object.assign({ error: code }, extra || {}), status || 400);
}
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
// Test hook only: the mock KV in _tests may shorten the settle
// window; a real KV binding carries no such property.
function settleMs(kv) {
  const v = kv && kv.__modchkSettleMs;
  return Number.isFinite(v) && v >= 0 ? v : MODULE_CHECK_SETTLE_MS;
}
function jitterMs(kv) {
  return Math.floor(Math.random() * (settleMs(kv) + 50));
}

// Lesson items for a target in the check language (VN country
// programmes carry Vietnamese only, and their check language is vi).
export function lessonItemsFor(target, qlang) {
  const entry = target ? LESSON_CHECKS[target.code] : null;
  if (!entry) return [];
  return entry[qlang] || entry.vi || entry.en || [];
}

const STEMS = {
  en: {
    statement: (t) => "Which statement matches the lesson \u201C" + t + "\u201D?",
    practice: (t) => "Which practice task is set in the lesson \u201C" + t + "\u201D?",
  },
  vi: {
    statement: (t) => "Câu nào sau đây đúng với bài học \u201C" + t + "\u201D?",
    practice: (t) => "Bài tập thực hành nào được giao trong bài học \u201C" + t + "\u201D?",
  },
};

// M4 (Checker round 5): distractors from other modules of the same
// programme made the correct option the only one sharing keywords
// with the stem -- choosing by keyword overlap scored 56-64% per
// question with no learning. Distractors now come from the whole
// lesson pool (all programmes, same language/kind), ranked by stem
// keyword overlap so several options share the stem's topic words,
// excluding the item's own programme and near-duplicates of the
// correct text (Jaccard >= 0.45, which could also be correct).
// Simulated keyword-overlap attack after this change: ~28% per
// question (near the 25% random rate), both-correct ~10%.
const STOPWORDS = new Set(("the a an and or of to in for on with is are be " +
  "which what how why when your you this that from as at by it its do does " +
  "can should một các của và là cho trong khi nào gì được có không với để " +
  "từ này đó bạn hãy").split(" "));
function topicTokens(s) {
  return new Set(String(s || "").toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w)));
}
function overlapCount(a, b) {
  let n = 0;
  for (const t of a) if (b.has(t)) n++;
  return n;
}
export function pickDistractors(target, items, item, field, qlang) {
  const stem = topicTokens(
    (field === "a" ? (item.q || item.t) : item.t) + " " + item.t);
  const correct = topicTokens(item[field]);
  const own = new Set(items.map((x) => x[field]));
  const pool = [];
  for (const [code, entry] of Object.entries(LESSON_CHECKS)) {
    if (target && code === target.code) continue;
    const list = entry[qlang] || entry.vi || entry.en || [];
    for (const x of list) {
      const text = x[field];
      if (!text || own.has(text)) continue;
      const toks = topicTokens(text);
      const inter = overlapCount(toks, correct);
      const jaccard = inter / Math.max(1, toks.size + correct.size - inter);
      if (jaccard >= 0.45) continue;
      pool.push([overlapCount(stem, toks), text]);
    }
  }
  pool.sort((a, b) => b[0] - a[0]);
  // Prefer distractors at least as keyword-rich against the stem
  // as the correct option itself, so max-overlap picking cannot
  // single the correct one out.
  const correctOverlap = overlapCount(stem, correct);
  const rich = pool.filter((x) => x[0] >= correctOverlap);
  const ranked = (rich.length >= 3 ? rich : pool).slice(0, 9);
  const top = shuffle(ranked.map((x) => x[1]));
  const picked = [];
  for (const text of top) {
    if (picked.length >= 3) break;
    if (!picked.includes(text)) picked.push(text);
  }
  if (picked.length < 3) { // pool too small: fall back to own programme
    for (const x of shuffle(items.filter((y) => y !== item))) {
      if (picked.length >= 3) break;
      if (!picked.includes(x[field])) picked.push(x[field]);
    }
  }
  return picked.slice(0, 3);
}

// The two server-side questions for one check: [{question, options,
// correct}] with options permuted. `correct` never leaves the server.
export function buildCheckQuestions(target, moduleIndex, qlang) {
  const items = lessonItemsFor(target, qlang);
  if (items.length < MODULE_CHECK_QUESTIONS + 2) return null;
  const stems = STEMS[qlang] || STEMS.en;
  let picks; // [itemIndex, kind] pairs, kinds: "check" | "practice"
  if (moduleIndex < items.length) {
    picks = [[moduleIndex, "check"], [moduleIndex, "practice"]];
  } else {
    // Pathway modules 5-6: two different lessons, one question each.
    const order = shuffle(items.map((_, i) => i));
    picks = [[order[0], "check"], [order[1], "practice"]];
  }
  const questions = picks.map(([itemIndex, kind]) => {
    const item = items[itemIndex];
    const field = kind === "check" ? "a" : "p";
    const distractors = pickDistractors(target, items, item, field, qlang);
    const options = shuffle([item[field], ...distractors]);
    return {
      question: kind === "check"
        ? (item.q || stems.statement(item.t))
        : stems.practice(item.t),
      options,
      correct: options.indexOf(item[field]),
    };
  });
  return shuffle(questions);
}

function questionLang(path, target, body) {
  if (target && target.kind === "programme" &&
      NAMED_PROGRAMMES[target.code] && NAMED_PROGRAMMES[target.code].lang === "vi")
    return "vi";
  if (typeof path === "string" && path.startsWith("/vi/")) return "vi";
  return body && body.lang === "vi" ? "vi" : "en";
}

async function scopedKey(prefix, acctKey, canonicalPath, moduleIndex) {
  const h = (await sha256Hex(canonicalPath)).slice(0, 24);
  return prefix + ":" + acctKey + ":" + h + ":" + moduleIndex;
}
async function stateKeys(acctKey, canonicalPath, moduleIndex) {
  return {
    state: await scopedKey("modchkstate", acctKey, canonicalPath, moduleIndex),
    // v2 keys, read once for migration when no state record exists
    // yet (in-flight tokens/cooldowns survive the deploy), deleted
    // on the first v3 transition.
    legacyActive: await scopedKey("modchkactive", acctKey, canonicalPath, moduleIndex),
    legacyCool: await scopedKey("modchkcool", acctKey, canonicalPath, moduleIndex),
  };
}

function emptyState() {
  return { v: 3, version: 0, nonce: "", active: null,
    coolUntil: 0, fails: 0, claim: null };
}
function parseState(raw) {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (!s || s.v !== 3 || !Number.isInteger(s.version) ||
        typeof s.nonce !== "string") return null;
    return {
      v: 3, version: s.version, nonce: s.nonce,
      active: typeof s.active === "string" ? s.active : null,
      coolUntil: Number(s.coolUntil) || 0,
      fails: Number(s.fails) || 0,
      claim: s.claim && typeof s.claim.nonce === "string" &&
        Number.isFinite(s.claim.at) ? s.claim : null,
    };
  } catch (e) { return null; }
}
async function readState(kv, keys) {
  const parsed = parseState(await kv.get(keys.state));
  if (parsed) return parsed;
  // Migration: synthesize version 0 from the v2 active/cooldown keys.
  const state = emptyState();
  state.nonce = "legacy";
  state.active = (await kv.get(keys.legacyActive)) || null;
  const rawCool = await kv.get(keys.legacyCool);
  if (rawCool) {
    try {
      const v = JSON.parse(rawCool);
      if (v && typeof v === "object") {
        state.coolUntil = v.until || 0;
        state.fails = v.fails || 0;
      } else throw new Error("legacy number");
    } catch (e) {
      state.coolUntil = parseInt(rawCool, 10) || 0;
      state.fails = state.coolUntil ? 1 : 0;
    }
  }
  return state;
}
function cooldownRetry(state) {
  return Math.max(0, Math.ceil((state.coolUntil - Date.now()) / 1000));
}
function claimRetry(state) {
  if (!state.claim) return 0;
  const left = state.claim.at + MODULE_CHECK_CLAIM_TTL * 1000 - Date.now();
  return left > 0 ? Math.max(1, Math.ceil(left / 1000)) : 0;
}

// One nonce+version transition attempt on the state record.
// mutate(state) returns {next: {active, coolUntil, fails, claim},
// tag?} to write, or {abort: value} to write nothing. Returns
// {ok: true, prev, next, tag} only when the written record is
// verified to still carry my nonce at my version after the settle
// window; {ok: false, conflict: true} when a concurrent transition
// won; {ok: false, abort: value} when mutate refused.
// Atomic lock path (Checker round 5 B2): when a Durable Object
// namespace is bound as env.MODCHK_LOCK (separate Worker in
// workers/modchk-lock/, bound to this Pages project), every state
// transition and daily-cap increment is decided by a single-
// threaded compare-and-swap inside the Durable Object, which is
// strongly consistent across locations -- the KV eventual-
// consistency window disappears. Without the binding the nonce+
// version KV protocol below remains as the fail-closed stand-in.
async function lockCall(lock, shard, payload) {
  const stub = lock.get(lock.idFromName(shard));
  const res = await stub.fetch("https://modchk-lock.internal/op", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("modchk lock unavailable");
  return res.json();
}

async function transitionState(kv, keys, mutate, lock) {
  const cur = await readState(kv, keys);
  const decision = mutate(cur);
  if (!decision || decision.abort !== undefined)
    return { ok: false, abort: decision ? decision.abort : null };
  if (lock) {
    const nonce = randomToken();
    const next = {
      v: 3, version: cur.version + 1, nonce,
      active: decision.next.active || null,
      coolUntil: decision.next.coolUntil || 0,
      fails: decision.next.fails || 0,
      claim: decision.next.claim || null,
    };
    let verdict;
    try {
      verdict = await lockCall(lock, keys.state, {
        op: "cas", key: keys.state,
        expectedVersion: cur.version, expectedNonce: cur.nonce,
        nextVersion: next.version, nextNonce: nonce,
      });
    } catch (e) {
      return { ok: false, conflict: true }; // fail closed, grade nothing
    }
    if (!verdict.ok) return { ok: false, conflict: true };
    await kv.put(keys.state, JSON.stringify(next),
      { expirationTtl: STATE_TTL });
    await kv.delete(keys.legacyActive);
    await kv.delete(keys.legacyCool);
    return { ok: true, prev: cur, next, tag: decision.tag };
  }
  // Pre-write re-read: if the record moved since my decision, abort
  // before writing so a stale decision never overwrites the winner.
  const again = await readState(kv, keys);
  if (again.version !== cur.version || again.nonce !== cur.nonce)
    return { ok: false, conflict: true };
  const nonce = randomToken();
  const next = {
    v: 3, version: cur.version + 1, nonce,
    active: decision.next.active || null,
    coolUntil: decision.next.coolUntil || 0,
    fails: decision.next.fails || 0,
    claim: decision.next.claim || null,
  };
  await kv.put(keys.state, JSON.stringify(next),
    { expirationTtl: STATE_TTL });
  await kv.delete(keys.legacyActive);
  await kv.delete(keys.legacyCool);
  await sleep(settleMs(kv));
  const verify = parseState(await kv.get(keys.state));
  if (!verify || verify.nonce !== nonce || verify.version !== next.version)
    return { ok: false, conflict: true };
  return { ok: true, prev: cur, next, tag: decision.tag };
}

// Daily cap with the same nonce+version protocol (the v2 counter was
// a bare get-then-put number: concurrent requests all read n and all
// wrote n+1, so the cap admitted everyone). Same key shape as
// rateOkValue so existing counts carry over; a legacy bare number
// parses as version 0. Bounded retries, then fail-closed (refuse).
async function consumeDailyCap(kv, bucket, acctKey, cap, lock) {
  const day = new Date().toISOString().slice(0, 10);
  const h = (await sha256Hex(String(acctKey || ""))).slice(0, 32);
  const key = "rate:" + bucket + ":" + day + ":" + h;
  if (lock) {
    try {
      const verdict = await lockCall(lock, key,
        { op: "incr", key, cap, ttlSeconds: 90000 });
      return !!verdict.ok;
    } catch (e) {
      return false; // fail closed
    }
  }
  for (let attempt = 0; attempt < 32; attempt++) {
    const read = async () => {
      const raw = await kv.get(key);
      if (!raw) return { n: 0, version: 0, nonce: "" };
      try {
        const v = JSON.parse(raw);
        if (v && typeof v === "object" && Number.isFinite(v.n))
          return { n: v.n, version: v.version || 0, nonce: v.nonce || "" };
      } catch (e) { /* legacy bare number below */ }
      return { n: parseInt(raw, 10) || 0, version: 0, nonce: "legacy" };
    };
    const cur = await read();
    if (cur.n >= cap) return false;
    const again = await read();
    if (again.version !== cur.version || again.nonce !== cur.nonce ||
        again.n !== cur.n) {
      await sleep(jitterMs(kv));
      continue;
    }
    const nonce = randomToken();
    await kv.put(key, JSON.stringify(
      { n: cur.n + 1, version: cur.version + 1, nonce }),
      { expirationTtl: 90000 });
    await sleep(settleMs(kv));
    const verify = await read();
    if (verify.nonce === nonce && verify.version === cur.version + 1 &&
        verify.n === cur.n + 1)
      return true;
    await sleep(jitterMs(kv)); // lost the race: re-read and retry
  }
  return false;
}

export async function moduleCheckStart(kv, who, body, env) {
  const lock = env && env.MODCHK_LOCK ? env.MODCHK_LOCK : null;
  const path = body && body.path;
  const target = learningTargetForPath(path);
  if (!target) return err("bad_path");
  const moduleIndex = body.module;
  if (!Number.isInteger(moduleIndex) || moduleIndex < 0 ||
      moduleIndex > MODULE_INDEX_MAX)
    return err("bad_module");
  const canonical = stripLangPrefix(path);
  const keys = await stateKeys(who.key, canonical, moduleIndex);
  const state = await readState(kv, keys);
  const retry = cooldownRetry(state);
  if (retry > 0) return err("module_check_cooldown", 429, { retry_after: retry });
  const claimLeft = claimRetry(state);
  if (claimLeft > 0)
    return err("module_check_cooldown", 429, { retry_after: claimLeft });
  // Already recorded: no question is issued (nothing to harvest, and
  // no verdict oracle for a tick the account already holds).
  const stored = await accountProgress(kv, who.key, who.acct);
  for (const [key, v] of Object.entries(stored))
    if (stripLangPrefix(key) === canonical &&
        verifiedIndexes(v).includes(moduleIndex))
      return json({ ok: true, already_recorded: true });
  if (!(await consumeDailyCap(kv, "modchk-start", who.key, MODULE_CHECK_DAILY_CAP, lock)))
    return err("rate_limited", 429);
  const qlang = questionLang(path, target, body);
  const questions = buildCheckQuestions(target, moduleIndex, qlang);
  if (!questions) return err("bank_incomplete", 503);
  // Issue the token only on a verified transition: concurrent starts
  // serialize through the state record, the last verified start is
  // the one active token, and a start that cannot verify its write
  // issues nothing (fail-closed) instead of a second live token.
  for (let attempt = 0; attempt < 10; attempt++) {
    const token = randomToken();
    await kv.put("modchk:" + token, JSON.stringify({
      v: 2, acctKey: who.key, path: canonical, module: moduleIndex,
      correct: questions.map((q) => q.correct),
      exp: Date.now() + MODULE_CHECK_TTL * 1000,
    }), { expirationTtl: MODULE_CHECK_TTL });
    const r = await transitionState(kv, keys, (s) => {
      const left = claimRetry(s);
      if (left > 0) return { abort: { code: "cooldown", retry_after: left } };
      const cool = cooldownRetry(s);
      if (cool > 0) return { abort: { code: "cooldown", retry_after: cool } };
      return {
        next: { active: token, coolUntil: s.coolUntil,
          fails: s.fails, claim: null },
        tag: { superseded: s.active },
      };
    }, lock);
    if (r.ok) {
      if (r.tag.superseded && r.tag.superseded !== token)
        await kv.delete("modchk:" + r.tag.superseded);
      // Only the token and the two questions leave the server: no
      // path / module / language echo, no ids, no correct positions.
      return json({ ok: true, token,
        questions: questions.map((q) => ({ question: q.question, options: q.options })) });
    }
    await kv.delete("modchk:" + token); // never leave an unverified token live
    if (r.abort && r.abort.code === "cooldown")
      return err("module_check_cooldown", 429, { retry_after: r.abort.retry_after });
    await sleep(jitterMs(kv));
  }
  return err("module_check_cooldown", 429, { retry_after: 2 });
}

// Resolve my grading claim into its final state (cooldown after a
// wrong answer, cleared after a correct one, untouched after a
// cap refusal). Bounded retries over fresh state; fields belonging
// to a newer claim/start that legitimately took over after my claim
// expired are preserved, never clobbered.
async function resolveClaim(kv, keys, claimNonce, verdict, lock) {
  for (let attempt = 0; attempt < 8; attempt++) {
    const r = await transitionState(kv, keys, (s) => {
      const mine = !!(s.claim && s.claim.nonce === claimNonce);
      return { next: {
        active: s.active,
        claim: mine ? null : s.claim,
        coolUntil: verdict.coolUntil(s, mine),
        fails: verdict.fails(s, mine),
      } };
    }, lock);
    if (r.ok) return true;
    await sleep(jitterMs(kv));
  }
  return false;
}

export async function moduleCheckAnswer(kv, who, body, env) {
  const lock = env && env.MODCHK_LOCK ? env.MODCHK_LOCK : null;
  const token = String((body && body.token) || "");
  if (!/^[a-f0-9]{48}$/.test(token)) return err("bad_token");
  // Both answers together, or nothing is graded: a partial submission
  // must not become a per-question oracle.
  const choices = body && body.choices;
  if (!Array.isArray(choices) || choices.length !== MODULE_CHECK_QUESTIONS ||
      choices.some((c) => !Number.isInteger(c) || c < 0 || c > 3))
    return err("bad_choices");
  const raw = await kv.get("modchk:" + token);
  if (!raw) return err("module_check_expired", 410);
  let sess = null;
  try { sess = JSON.parse(raw); } catch (e) { sess = null; }
  if (!sess || sess.v !== 2 || !Array.isArray(sess.correct) ||
      sess.exp <= Date.now()) {
    await kv.delete("modchk:" + token);
    return err("module_check_expired", 410);
  }
  if (sess.acctKey !== who.key) {
    // Do NOT burn the owner's token (Checker round 5 minor): the
    // 48-hex token is unguessable, the owner keeps their attempt.
    return err("module_check_not_yours", 403);
  }
  const keys = await stateKeys(who.key, sess.path, sess.module);
  // Claim the spend atomically (nonce+version, fail-closed): only
  // the currently active token can be claimed, only one concurrent
  // answer wins the claim, and only the winner is graded. Losers --
  // duplicates, superseded stockpile tokens, racers -- are refused
  // ungraded. Cooldown is re-checked inside the same transition, so
  // no token issued earlier can be spent inside a cooldown; that
  // attempt burns the token, as in v2.
  const claimNonce = randomToken();
  const claim = await transitionState(kv, keys, (s) => {
    if (s.active !== token || claimRetry(s) > 0)
      return { abort: { code: "superseded" } };
    const cool = cooldownRetry(s);
    if (cool > 0)
      return {
        next: { active: null, coolUntil: s.coolUntil,
          fails: s.fails, claim: null },
        tag: { code: "cooldown", retry_after: cool },
      };
    return {
      next: { active: null, coolUntil: s.coolUntil, fails: s.fails,
        claim: { token, nonce: claimNonce, at: Date.now() } },
      tag: { code: "claimed", fails: s.fails },
    };
  }, lock);
  if (!claim.ok) {
    // Lost the race or not the active token: grade nothing. The
    // session is dead either way (spent by the winner, superseded,
    // or never active), so remove it.
    await kv.delete("modchk:" + token);
    return err("module_check_superseded", 410);
  }
  await kv.delete("modchk:" + token); // single use, right or wrong
  if (claim.tag.code === "cooldown")
    return err("module_check_cooldown", 429, { retry_after: claim.tag.retry_after });
  if (!(await consumeDailyCap(kv, "modchk-answer", who.key, MODULE_CHECK_DAILY_CAP, lock))) {
    await resolveClaim(kv, keys, claimNonce, {
      coolUntil: (s) => s.coolUntil,
      fails: (s) => s.fails,
    }, lock);
    return err("rate_limited", 429);
  }
  const correct = choices.every((c, i) => c === sess.correct[i]);
  if (!correct) {
    const fails = claim.tag.fails + 1;
    const wait = Math.min(
      MODULE_CHECK_COOLDOWN * 2 ** (fails - 1), MODULE_CHECK_COOLDOWN_MAX);
    const until = Date.now() + wait * 1000;
    await resolveClaim(kv, keys, claimNonce, {
      coolUntil: (s) => Math.max(s.coolUntil, until),
      fails: (s) => Math.max(s.fails, fails),
    }, lock);
    // Joint verdict only: not which question, not the right options.
    return json({ ok: true, correct: false, retry_after: wait });
  }
  await resolveClaim(kv, keys, claimNonce, {
    coolUntil: (s, mine) => (mine ? 0 : s.coolUntil),
    fails: (s, mine) => (mine ? 0 : s.fails),
  }, lock);
  // Record the tick server-side: verified is the gate's evidence,
  // done mirrors it for dashboard display. Flags already stored for
  // this path (practice/official/portfolio) are preserved; entries
  // stored under a language-prefixed variant of the same path are
  // merged in so completion unions across languages. Concurrent
  // correct answers for other modules of the same path write the
  // same progress record, so union-then-verify with bounded retries
  // instead of a blind read-modify-write that drops a tick.
  for (let attempt = 0; attempt < 8; attempt++) {
    const stored = await accountProgress(kv, who.key, who.acct);
    const verified = new Set([sess.module]);
    const entry = { done: [], verified: [],
      practice: false, official: false, portfolio: false };
    for (const [key, v] of Object.entries(stored)) {
      if (stripLangPrefix(key) !== sess.path || !v || typeof v !== "object")
        continue;
      for (const n of verifiedIndexes(v)) verified.add(n);
      for (const f of ["practice", "official", "portfolio"])
        if (v[f] === true) entry[f] = true;
    }
    entry.verified = Array.from(verified).sort((a, b) => a - b);
    entry.done = entry.verified.slice();
    await saveProgressEntry(kv, who.key, sess.path, entry);
    const check = await accountProgress(kv, who.key, who.acct);
    let recorded = false;
    for (const [key, v] of Object.entries(check))
      if (stripLangPrefix(key) === sess.path &&
          verifiedIndexes(v).includes(sess.module))
        recorded = true;
    if (recorded) break;
    await sleep(jitterMs(kv));
  }
  return json({ ok: true, correct: true });
}
