// POST /api/exam/start — start an official examination sitting.
// Picks 30 questions (5 per module, exactly 1 safety question per module)
// from the server-only bank, shuffles question and option order, stores the
// sitting in KV, and returns questions WITHOUT answers. Free; adults only;
// the only personal data stored is the certificate name, kept in the
// registry only if the candidate passes (shown when the code is verified).
import { BANKS } from "../../_lib/exam-bank.js";
import { PROG_BANKS } from "../../_lib/esg-carbon-bank.js";
import { ENV_PROG_BANKS } from "../../_lib/env-wave23-bank.js";
import { VN_PROG_BANKS } from "../../_lib/vn-programme-bank.js"; // vn-programme-20261227
const ALL_PROG_BANKS = { ...PROG_BANKS, ...ENV_PROG_BANKS, ...VN_PROG_BANKS };
import { NAMED_PROGRAMMES } from "../../_lib/programmes.js";
import { json, shuffle, randomToken, registry, FACULTIES } from "../../_lib/exam-common.js";
import { attemptGate } from "../../_lib/assessment.js";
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

  // Regulations attempt rule: max 3 official attempts per faculty in
  // 30 days, at least 7 days apart (per candidate name + IP).
  const gate = await attemptGate(kv, request, "foundation:" + (programme || faculty), name);
  if (!gate.ok) return json({ error: gate.error }, 429);

  // env-wave23 paper size: Foundation 30 (5/module), Practitioner/Coordinator 40 (7,7,7,7,6,6; all 6 safety).
  const adv = programme && NAMED_PROGRAMMES[programme].level && NAMED_PROGRAMMES[programme].level !== "foundation";
  const perModule = adv ? [7, 7, 7, 7, 6, 6] : [5, 5, 5, 5, 5, 5];
  const picked = [];
  for (let m = 1; m <= 6; m++) {
    const inMod = BANK.filter((q) => q.module === m);
    const safety = shuffle(inMod.filter((q) => q.safety));
    const rest = shuffle(inMod.filter((q) => !q.safety));
    picked.push(safety[0], ...rest.slice(0, perModule[m - 1] - 1),
      ...safety.slice(1, Math.max(1, perModule[m - 1] - rest.length))); // vn-programme-20261227 fill
  }
  const questions = [];
  const perms = {};
  for (const q of shuffle(picked)) {
    const perm = shuffle([0, 1, 2, 3]); // perm[displayIndex] = originalIndex
    perms[q.id] = perm;
    const src = q[qlang] || q.en;
    questions.push({
      id: q.id, module: q.module, q: src.q,
      options: perm.map((oi) => src.options[oi]),
    });
  }
  const token = randomToken();
  const deadline = Date.now() + (adv ? 45 : 30) * 60000;
  await kv.put("sess:" + token, JSON.stringify({
    name, qlang, faculty, programme, perms, deadline, ids: questions.map((q) => q.id),
    acctKey: who.key, acctId: who.acct.id, email: who.acct.email,
  }), { expirationTtl: adv ? 3600 : 2700 });
  return json({ token, deadline, faculty, programme, questions });
}
