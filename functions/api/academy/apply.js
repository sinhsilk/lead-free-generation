// POST /api/academy/apply — Practitioner-and-above evidence application.
// Applications enter a queue. No higher certificate is issued until a
// named Assessment Board is published and approved; the status says so.
// Gates enforced here: same-faculty Foundation certificate in the
// registry, valid and unexpired, programme matching the faculty (legacy
// pre-Academy codes never pass), applicant name matching the certificate,
// and the ladder — Lead needs Practitioner/Educator, Trainer/Assessor
// needs Lead, Advanced needs Trainer/Assessor, each in the same faculty
// and name. GET ?code=APP-XXXXXXXX — application status by code.
import { json, registry, FACULTIES, LANGS, clean, validEmail,
  readBody, rateOk, newCode, today } from "../../_lib/academy-common.js";
import { LEVELS, facultyCertTitle, sameName, recordUsable }
  from "../../_lib/programmes.js";

const APPLY_LEVELS = ["practitioner", "lead", "trainer", "advanced"];

async function checkCert(kv, code, faculty, levelSlug, name) {
  const want = LEVELS[levelSlug];
  const re = new RegExp("^LFG-" + faculty + "-\\d{8}-" + want.code + "-[A-Z2-9]{8}$");
  if (!re.test(code)) return { error: "bad_cert_faculty" };
  const raw = await kv.get("cert:" + code);
  if (!raw) return { error: "cert_not_in_registry" };
  const r = JSON.parse(raw);
  if (r.faculty !== faculty || r.programme !== FACULTIES[faculty].name)
    return { error: "cert_wrong_programme" };
  if ((r.level_slug || levelSlug) !== levelSlug && r.level !== want.label &&
      !(levelSlug === "practitioner" && faculty === "EDU" && r.level === "Educator"))
    return { error: "cert_wrong_level" };
  if (!recordUsable(r, today()))
    return { error: "cert_not_valid", status: r.status || "expired" };
  if (!sameName(r.name, name)) return { error: "cert_name_mismatch" };
  return { record: r };
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);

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

  const body = await readBody(request);
  if (!body) return json({ error: "bad_json" }, 400);
  if (isLookupBody(body)) return lookupStatus(kv, body.code);
  if (body.website) return json({ ok: true }); // honeypot
  const name = clean(body.name, 80);
  const email = clean(body.email, 120).toLowerCase();
  const faculty = clean(body.faculty, 4).toUpperCase();
  const level = clean(body.level, 20).toLowerCase();
  const cert = clean(body.cert, 40).replace(/\s+/g, "").toUpperCase();
  const prevCert = clean(body.prev_cert, 40).replace(/\s+/g, "").toUpperCase();
  const evidence = clean(body.evidence, 4000);
  const language = LANGS.includes(body.language) ? body.language : "en";
  if (name.length < 2) return json({ error: "bad_name" }, 400);
  if (!validEmail(email)) return json({ error: "bad_email" }, 400);
  if (!FACULTIES[faculty]) return json({ error: "bad_faculty" }, 400);
  if (!APPLY_LEVELS.includes(level)) return json({ error: "bad_level" }, 400);
  if (evidence.length < 50) return json({ error: "evidence_too_short" }, 400);
  if (body.attest !== true) return json({ error: "attest_required" }, 400);
  const fnd = await checkCert(kv, cert, faculty, "foundation", name);
  if (fnd.error) return json(fnd, 400);
  const prevLevel = LEVELS[level].prev;
  if (prevLevel && prevLevel !== "foundation") {
    if (!prevCert)
      return json({ error: "prev_cert_required", prev_level: prevLevel,
        note: "This level requires the " + facultyCertTitle(faculty, prevLevel) +
          " first. No higher certificate is issued until the named Assessment Board is published." }, 400);
    const prev = await checkCert(kv, prevCert, faculty, prevLevel, name);
    if (prev.error) return json(prev, 400);
  }
  if (!(await rateOk(kv, request, "apply", 10)))
    return json({ error: "rate_limited" }, 429);
  const code = await newCode(kv, "APP-", "app:", 8);
  if (!code) return json({ error: "code_collision" }, 500);
  const certTitle = facultyCertTitle(faculty, level);
  const rec = { code, name, email, faculty, level, cert,
    prev_cert: prevCert || null, evidence, language,
    programme: FACULTIES[faculty].name, cert_title: certTitle,
    status: "queued_board_forming", date: today() };
  await kv.put("app:" + code, JSON.stringify(rec));
  return json({ ok: true, code, status: rec.status, faculty, level,
    programme: rec.programme, cert_title: certTitle,
    note: "Application received into the queue for the " + certTitle +
      ". No higher certificate is issued until the named Assessment Board is published and approved. Keep your code to check status." });
}

async function lookupStatus(kv, codeIn) {
  const code = clean(codeIn, 20).toUpperCase();
  if (!/^APP-[A-Z2-9]{8}$/.test(code)) return json({ found: false, code });
  const raw = await kv.get("app:" + code);
  if (!raw) return json({ found: false, code });
  const r = JSON.parse(raw);
  return json({ found: true, code, status: r.status, faculty: r.faculty,
    level: r.level, programme: r.programme || FACULTIES[r.faculty].name,
    cert_title: r.cert_title || facultyCertTitle(r.faculty, r.level),
    date: r.date,
    note: r.status === "queued_board_forming"
      ? "Queued. The Assessment Board is being formed; formal assessment opens only after its named members are published and approved."
      : undefined });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  return lookupStatus(kv, new URL(request.url).searchParams.get("code"));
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
