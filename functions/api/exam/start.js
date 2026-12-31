// POST /api/exam/start — start an official examination sitting.
// Server-side gates, in order, before any attempt is counted:
//   1. signed-in learner account (certificate name comes from it);
//   2. honour declaration AND an explicit adult (18+) confirmation,
//      recorded against the account (see confirmAdult in assessment.js);
//   3. named Practitioner/Coordinator: a valid Foundation certificate in
//      the same faculty held by this account;
//   4. learning complete: all six module lessons recorded complete in
//      the account's server-side progress for this programme/faculty.
// The paper is then drawn exactly to the canonical blueprint in
// programmes.js (EXAM_BLUEPRINT): Foundation 30 questions, 5 per module;
// Practitioner/Coordinator 40, 7/7/7/7/6/6 per module; exactly 6
// safety/ethics questions, one per module, in both cases. Banks carry no
// learning-outcome tag, so no outcome distribution is claimed or drawn.
// Attempt rule: max 3 official attempts per programme in 30 days, at
// least 7 days apart, per learner account. Questions are returned
// WITHOUT answers; the sitting is stored in KV.
import { BANKS } from "../../_lib/exam-bank.js";
import { PROG_BANKS } from "../../_lib/esg-carbon-bank.js";
import { ENV_PROG_BANKS } from "../../_lib/env-wave23-bank.js";
import { VN_PROG_BANKS } from "../../_lib/vn-programme-bank.js"; // vn-programme-20261227
const ALL_PROG_BANKS = { ...PROG_BANKS, ...ENV_PROG_BANKS, ...VN_PROG_BANKS };
import { NAMED_PROGRAMMES, programmeLevel, pickExamPaper } from "../../_lib/programmes.js";
import { json, shuffle, randomToken, registry, FACULTIES } from "../../_lib/exam-common.js";
import { attemptGate, confirmAdult, foundationPrerequisite,
  learningComplete } from "../../_lib/assessment.js";
import { requireAccount } from "../../_lib/account.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "bad_json" }, 400); }
  const who = await requireAccount(kv, request, env);
  if (!who) return json({ error: "login_required" }, 401);
  const name = who.acct.name;
  let qlang = body && body.qlang === "vi" ? "vi" : "en";
  if (name.length < 2 || name.length > 80 || /[<>]/.test(name)) {
    return json({ error: "bad_name" }, 400);
  }
  if (!body || body.honour !== true) return json({ error: "honour_required" }, 400);
  const programme = NAMED_PROGRAMMES[body.faculty] ? body.faculty : null;
  if (!programme && !FACULTIES[body.faculty]) return json({ error: "bad_faculty" }, 400);
  const faculty = programme ? NAMED_PROGRAMMES[programme].faculty : body.faculty;
  // vn-programme-20261227: a lang:"vi" country programme is examined in
  // Vietnamese only, enforced server-side whatever the client asks.
  if (programme && NAMED_PROGRAMMES[programme].lang === "vi") qlang = "vi";
  const BANK = programme ? ALL_PROG_BANKS[programme] : BANKS[faculty];
  if (!BANK) return json({ error: "bad_faculty" }, 400);
  const level = programme ? programmeLevel(programme) : "foundation";

  const adult = await confirmAdult(kv, who, body);
  if (!adult.ok) return json({ error: adult.error }, 403);

  const foundation = await foundationPrerequisite(kv, who, programme);
  if (!foundation.ok)
    return json({ error: foundation.error, faculty: foundation.faculty }, 403);

  const learning = await learningComplete(kv, who, programme, faculty);
  if (!learning.ok)
    return json({ error: learning.error, path: learning.path,
      done: learning.done, missing: learning.missing }, 403);

  // Draw before counting the attempt, so a bank that cannot meet the
  // blueprint fails closed without burning one of the candidate's attempts.
  const paper = pickExamPaper(BANK, level);
  if (!paper) return json({ error: "bank_incomplete" }, 503);

  const gate = await attemptGate(kv, "exam:" + (programme || faculty),
    who.acct.id || who.key);
  if (!gate.ok) return json({ error: gate.error }, 429);

  const questions = [];
  const perms = {};
  for (const q of paper.questions) {
    const perm = shuffle([0, 1, 2, 3]); // perm[displayIndex] = originalIndex
    perms[q.id] = perm;
    const src = q[qlang] || q.en;
    questions.push({
      id: q.id, module: q.module, q: src.q,
      options: perm.map((oi) => src.options[oi]),
    });
  }
  const token = randomToken();
  const deadline = Date.now() + paper.blueprint.minutes * 60000;
  await kv.put("sess:" + token, JSON.stringify({
    name, qlang, faculty, programme, level, perms, deadline,
    ids: questions.map((q) => q.id),
    blueprint: { total: paper.blueprint.total, safety: paper.blueprint.safety,
      perModule: paper.blueprint.perModule, perModuleCounts: paper.perModuleCounts },
    adultConfirmedAt: adult.confirmed_at,
    foundationCert: foundation.code,
    acctKey: who.key, acctId: who.acct.id, email: who.acct.email,
  }), { expirationTtl: (paper.blueprint.minutes + 15) * 60 });
  return json({ token, deadline, faculty, programme, level,
    blueprint: { total: paper.blueprint.total, safety: paper.blueprint.safety,
      perModule: paper.blueprint.perModule },
    questions });
}
