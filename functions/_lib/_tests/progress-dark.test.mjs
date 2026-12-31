// Node tests (31/12/2026): progress_save records NO module ticks --
// client-sent done/verified lists are ignored even for a real
// programme page with done[0..5] (only the server-graded module
// check writes verified ticks, see module-check.test.mjs); stage
// flags still sync for real programme pages only. Plus the
// Academy/exam dark-mode text colours measure >= 4.5:1.
// Run: node --test functions/_lib/_tests/progress-dark.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { FACULTIES, NAMED_PROGRAMMES, PATHWAYS, LEARNING_PATHS,
  isLearningPath, learningPathFor, progressComplete } from "../programmes.js";
import { emailKey, createSession, saveProgressEntry,
  accountProgress } from "../account.js";
import { onRequestPost as accountPost } from "../../api/account.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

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
let seq = 0;
async function makeLearner(kv) {
  seq++;
  const email = "progress" + seq + "@example.org";
  const key = await emailKey(email);
  const acct = { id: "acct" + String(seq).padStart(12, "0"),
    name: "Nguyen Van An", email, lang: "en", created: "2026-12-01",
    certs: [], progress: {}, attempts: [], sessions: [],
    pw_set: true, pwv: 0 };
  await kv.put(key, JSON.stringify(acct));
  const token = await createSession(kv, key, acct, {});
  return { key, acct, cookie: "lfg_acct=" + token };
}
async function save(kv, learner, progress, headers) {
  const res = await accountPost({
    request: new Request("https://leadfreegeneration.org/api/account", {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json",
        "X-LFG-Account": "1", cookie: learner.cookie }, headers || {}),
      body: JSON.stringify({ action: "progress_save", progress }),
    }),
    env: { CERT_REGISTRY: kv },
  });
  return { status: res.status, json: await res.json() };
}

test("learning path set covers faculties, named programmes, pathways", () => {
  assert.equal(LEARNING_PATHS.length,
    Object.keys(FACULTIES).length + Object.keys(NAMED_PROGRAMMES).length +
    Object.keys(PATHWAYS).length);
  for (const p of LEARNING_PATHS) {
    assert.ok(isLearningPath(p), p);
    assert.ok(isLearningPath("/vi" + p), "/vi" + p);
    assert.ok(isLearningPath("/zh" + p), "/zh" + p);
  }
  for (const bad of ["/", "/academy/", "/academy/catalog/",
    "/academy/dashboard/", "/academy/programmes/not-a-programme/",
    "/academy/pathways/not-a-pathway/", "/academy/xxx/",
    "/learn/exam/", "/en/academy/chd/", "/academy/chd",
    "/academy/chd/?x=1", "academy/chd/", "", null, 42, "__proto__"])
    assert.equal(isLearningPath(bad), false, String(bad));
});

test("self-declared ticks ignored; flags sync; outside entries dropped", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const faculty = learningPathFor(null, "CHD");
  const named = learningPathFor("ESGF", null);
  const r = await save(kv, learner, {
    [faculty]: { done: [0, 1, 5], verified: [0, 1, 5], practice: true },
    ["/vi" + named]: { done: [0, 2] },
    "/academy/pathways/lead-safe-schools/": { done: [0], official: true },
    "/academy/catalog/": { done: [0, 1, 2, 3, 4, 5], official: true },
    "/": { done: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
    "/academy/programmes/invented/": { done: [0, 1, 2, 3, 4, 5] },
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.dropped, 3);
  // done[0,1,5] + verified[0,1,5] + done[0,2] + done[0] all ignored.
  assert.equal(r.json.unverified_dropped, 3 + 2 + 1);
  assert.deepEqual(r.json.progress[faculty].done, []);
  assert.deepEqual(r.json.progress[faculty].verified, []);
  assert.equal(r.json.progress[faculty].practice, true);
  assert.deepEqual(r.json.progress["/vi" + named].done, []);
  assert.equal(
    r.json.progress["/academy/pathways/lead-safe-schools/"].official, true);
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(Object.keys(stored).sort(),
    [faculty, "/vi" + named, "/academy/pathways/lead-safe-schools/"].sort());
  assert.deepEqual(stored[faculty].verified, []);
});

test("malformed entries dropped; verified ticks survive progress_save", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const path = learningPathFor(null, "EDU");
  // A server-verified entry already on record (written by the module
  // check) must not be wiped by a later flags-only sync.
  await saveProgressEntry(kv, learner.key, path,
    { done: [0, 3, 5], verified: [0, 3, 5],
      practice: false, official: false, portfolio: false });
  const r = await save(kv, learner,
    { [path]: { done: [-1, 0, 3, 5, 6, 99], practice: true } });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json.progress[path].verified, [0, 3, 5]);
  assert.deepEqual(r.json.progress[path].done, [0, 3, 5]);
  const bad = await save(kv, learner,
    { [path]: { done: [1, "2"] }, "/academy/bat/": { done: "all" } });
  assert.equal(bad.json.dropped, 2);
  assert.deepEqual(bad.json.progress[path].verified, [0, 3, 5]);
});

test("self-declared 0..5 cannot complete the learning gate", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await save(kv, learner, {
    "/academy/catalog/": { done: [0, 1, 2, 3, 4, 5] },
    [learningPathFor("ESGF", null)]:
      { done: [0, 1, 2, 3, 4, 5], verified: [0, 1, 2, 3, 4, 5] },
  });
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.equal(progressComplete(stored,
    learningPathFor("ESGF", null), 6).complete, false);
});

test("legacy non-programme entries purged; legacy done rewritten", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  await saveProgressEntry(kv, learner.key, "/",
    { done: [0, 1, 2, 3, 4, 5, 6, 7, 8], practice: false, official: false });
  await saveProgressEntry(kv, learner.key, "/academy/chd/",
    { done: [0, 7], practice: false, official: false, portfolio: false });
  const r = await save(kv, learner,
    { "/academy/chd/": { done: [1] } });
  assert.equal(r.json.purged, 1);
  // Legacy self-declared done[0] is not verified: rewritten to [].
  assert.deepEqual(r.json.progress["/academy/chd/"].done, []);
  assert.deepEqual(r.json.progress["/academy/chd/"].verified, []);
  const stored = await accountProgress(kv, learner.key, learner.acct);
  assert.deepEqual(Object.keys(stored), ["/academy/chd/"]);
  assert.deepEqual(stored["/academy/chd/"].done, []);
});

test("auth and CSRF guards unchanged", async () => {
  const kv = mockKv();
  const learner = await makeLearner(kv);
  const noCookie = await save(kv, { cookie: "" },
    { "/academy/chd/": { done: [0] } });
  assert.equal(noCookie.status, 401);
  const noHeader = await accountPost({
    request: new Request("https://leadfreegeneration.org/api/account", {
      method: "POST",
      headers: { "Content-Type": "application/json",
        cookie: learner.cookie },
      body: JSON.stringify({ action: "progress_save",
        progress: { "/academy/chd/": { done: [0] } } }),
    }),
    env: { CERT_REGISTRY: kv },
  });
  assert.equal(noHeader.status, 403);
});

// ---------- dark-mode contrast ----------
function lum(hex) {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
function blend(fg, bg, alpha) {
  const f = [0, 2, 4].map((i) => parseInt(fg.slice(1 + i, 3 + i), 16));
  const b = [0, 2, 4].map((i) => parseInt(bg.slice(1 + i, 3 + i), 16));
  return "#" + f.map((v, i) =>
    Math.round(alpha * v + (1 - alpha) * b[i]).toString(16).padStart(2, "0"))
    .join("");
}
// Dark surfaces from site-base.css :root dark block.
const BG = "#0b1510", BG2 = "#101d16", CARD = "#14231b", LEAF = "#182b21",
  DEEP = "#0a2a1f", AMBER_BG = "#2b2113";
const PAIRS = [
  // [label, text, surface]
  ["body ink on bg", "#edf4ef", BG],
  ["body ink on card", "#edf4ef", CARD],
  ["secondary ink2 on bg", "#a9bdb1", BG],
  ["secondary ink2 on card", "#a9bdb1", CARD],
  ["secondary ink2 on bg2", "#a9bdb1", BG2],
  ["secondary ink2 on leaf", "#a9bdb1", LEAF],
  ["link green2 on bg", "#a5e0c2", BG],
  ["link green2 on card", "#a5e0c2", CARD],
  ["amber text on bg", "#eda64f", BG],
  ["amber text on amber-bg", "#eda64f", AMBER_BG],
  ["ink on amber-bg", "#edf4ef", AMBER_BG],
  ["source note on bg", "#a9c4b2", BG],
  ["visited link on bg", "#c9a6d8", BG],
  ["footer text on green-deep", "#c4d8ca", DEEP],
  ["footer legal on green-deep", "#a9c4b2", DEEP],
  ["util text on green-deep", "#dcebe2", DEEP],
  ["util link on green-deep", "#f3c98a", DEEP],
  ["form-sent dark", "#d3efdd", "#123524"],
  ["form-error dark", "#ffcdd2", "#3a1712"],
  ["steps3 number (fixed)", "#9fd8ae", blend("#000000", BG, 0.25)],
  ["exam checked option (fixed)", "#e8f2ea", "#173d29"],
  ["exam meta (fixed)", "#b9cdc0", BG],
  ["exam form error (fixed)", "#ffb59d", BG],
  ["exam result (fixed)", "#e8f2ea", "#102018"],
  ["exam review (fixed)", "#e8f2ea", "#102018"],
  ["exam secondary button (fixed)", "#9fd8ae", BG],
  ["exam warn", "#ffe8d6", "#2a1503"],
  ["exam restore", "#e8f2ea", "#102018"],
  ["exam status", "#cfe3d4", BG],
  ["exam saved note", "#b9cdc0", BG],
  ["qmap answered", "#e8f2ea", "#173d29"],
  ["filled button white on #14532d", "#ffffff", "#14532d"],
  ["secondary button #9fd8ae on bg", "#9fd8ae", BG],
  ["account accent on card", "#9fd8ae", CARD],
  ["account danger on card", "#f2b8b5", CARD],
  ["account danger on error tint", "#f2b8b5",
    blend("#f2b8b5", CARD, 0.10)],
  ["journey steps ink at .75 opacity", blend("#edf4ef", BG, 0.75), BG],
  ["account sub ink at .85 opacity", blend("#edf4ef", CARD, 0.85), CARD],
  ["course path ink at .75 opacity", blend("#edf4ef", CARD, 0.75), CARD],
  ["placeholder ink2 on card", "#a9bdb1", CARD],
  ["search mark ink on amber-bg", "#edf4ef", AMBER_BG],
  ["amber button label", "#1a1206", "#eda64f"],
  ["subnav current label", "#0b1510", "#8fd3b2"],
  ["certificate small print (light paper)", "#565d66", "#faf4e4"],
];
test("dark-mode main text contrast >= 4.5:1 (computed)", () => {
  let min = Infinity, minLabel = "";
  for (const [label, fg, bg] of PAIRS) {
    const c = contrast(fg, bg);
    if (c < min) { min = c; minLabel = label; }
    assert.ok(c >= 4.5, label + " " + fg + " on " + bg + " = " + c.toFixed(2));
  }
  console.log("contrast pairs:", PAIRS.length,
    "minimum:", min.toFixed(2) + ":1 (" + minLabel + ")");
});

test("dark fixes are present in the CSS files", () => {
  const read = (p) => readFileSync(join(ROOT, p), "utf8");
  const simple = read("toolkit-assets/academy-simple.css");
  const exam = read("toolkit-assets/exam.css");
  const journey = read("toolkit-assets/academy-journey.css");
  const account = read("toolkit-assets/academy-account.css");
  const base = read("site-base.css");
  for (const [css, needle] of [
    [simple, ".lfg-steps3 b{color:#9fd8ae}"],
    [exam, ".lfg-exam-opt:has(input:checked){background:#173d29"],
    [exam, ".lfg-exam-meta{color:#b9cdc0}"],
    [exam, ".lfg-exam-form-error{color:#ffb59d}"],
    [journey, ".lfg-journey{border-color:#5f8a6e}"],
    [account, "rgba(159,216,174,.65)"],
    [base, ".form-sent{background:#123524"],
  ]) assert.ok(css.includes(needle), needle);
  // component borders on dark clear the 3:1 non-text floor
  assert.ok(contrast("#5f8a6e", BG) >= 3,
    "border #5f8a6e on bg = " + contrast("#5f8a6e", BG).toFixed(2));
  assert.ok(contrast(blend("#9fd8ae", BG, 0.45), BG) >= 3,
    "border rgba(159,216,174,.45) on bg = " +
    contrast(blend("#9fd8ae", BG, 0.45), BG).toFixed(2));
  console.log("border contrast: #5f8a6e =",
    contrast("#5f8a6e", BG).toFixed(2) + ":1, rgba(159,216,174,.45) =",
    contrast(blend("#9fd8ae", BG, 0.45), BG).toFixed(2) + ":1");
});
