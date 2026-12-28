// Programme Affiliate API for Lead-Free Generation (17/12/2026).
// Proposal: reports/lfg-membership-programme-proposal-2026-12-17.md
// "Programme Affiliate", not voting membership: Lead-Free Generation is a
// programme hosted by RIDES HCMC Branch, not an independently registered
// organisation. Registration is free, enters a review queue, and promises
// nothing: no approval, no funding, no endorsement of any organisation or
// product, and no voting rights.
//
// POST /api/network/affiliate
//   JSON (Accept: application/json) or a plain no-JS form POST
//   (application/x-www-form-urlencoded / multipart). Fields:
//     org, tier (community|education|public|industry|observer), country,
//     contact_name, contact_email, website, field,
//     commitments (checkbox: attest to the programme commitments),
//     conflicts (declared conflicts of interest, "none" is an answer),
//     industry_activity + industry_plan (required when tier=industry),
//     public_consent (checkbox: may list org/tier/country/field publicly),
//     language, website_hp (honeypot, must stay empty; the real website
//     field is "website").
//   JSON success: { ok, code: "AFF-XXXXXXXX", status: "pending", note }.
//   No-JS success: 303 redirect back to the referring page (same pattern
//   as api/contact.js) with ?affiliate=pending&code=AFF-XXXXXXXX;
//   failure: ?affiliate=failed&reason=<error_code>. The join page should
//   read those parameters and show the code / the reason. Contact name
//   and email are never put in the redirect or any public output.
//
// GET /api/network/affiliate?code=AFF-XXXXXXXX
//   { found, status (pending|approved|suspended|revoked|expired|
//     rejected), tier, org, country, date, expiry }. Unknown or
//   malformed codes return { found: false }.
// GET /api/network/affiliate?list=public
//   Public register: only approved affiliates who gave public_consent.
//   { ok, count, affiliates: [{ org, tier, country, field, code, year }] }
// GET /api/network/affiliate?badge=AFF-XXXXXXXX
//   Badge data only for an approved, unexpired affiliate:
//   { found: true, badge: true, org, tier, code, year, verify_url }.
//   Anything else: { found: false, badge: false, status: "not_approved" }
//   (or "not_found" for an unknown/malformed code). A badge is not an
//   endorsement and must never sit next to a lead product.
//
// Storage: same KV namespace as the certificate registry (CERT_REGISTRY),
// prefix "affiliate:". Approval/suspension/revocation/expiry are set by
// editing the record's status (and expiry/approved_date) in KV; there is
// deliberately no public endpoint that can change a status.
import { json, registry, LANGS, clean, validEmail,
  readBody, rateOk, newCode, today } from "../../_lib/academy-common.js";

const TIERS = ["community", "education", "public", "industry", "observer"];
const CODE_RE = /^AFF-[A-Z2-9]{8}$/;
const VERIFY_BASE = "https://leadfreegeneration.org/network/affiliates/?code=";
const JOIN_URL = "https://leadfreegeneration.org/network/affiliates/";
const NOTE = "Application received and pending review. Keep your code to " +
  "check the status. Registration does not guarantee approval, funding " +
  "or endorsement, and Programme Affiliates have no voting rights.";

function wantsJson(request) {
  const accept = request.headers.get("Accept") || "";
  const ct = request.headers.get("content-type") || "";
  return accept.indexOf("application/json") !== -1 ||
    ct.indexOf("application/json") !== -1;
}

// No-JS plain POST: redirect back to the page the form was on, carrying
// only the outcome (and, on success, the applicant's own code).
function redirectBack(request, params) {
  let url;
  try {
    url = new URL(request.headers.get("Referer") || JOIN_URL);
    // Open-redirect guard (same as api/contact.js): this site only.
    if (url.protocol !== "https:" ||
        (url.hostname !== "leadfreegeneration.org" &&
         url.hostname !== "www.leadfreegeneration.org")) {
      url = new URL(JOIN_URL);
    }
  } catch (e) {
    url = new URL(JOIN_URL);
  }
  url.searchParams.delete("affiliate");
  url.searchParams.delete("code");
  url.searchParams.delete("reason");
  Object.keys(params).forEach(function (k) {
    url.searchParams.set(k, params[k]);
  });
  url.hash = "affiliate-form";
  return Response.redirect(url.toString(), 303);
}

function fail(request, error, status) {
  return wantsJson(request)
    ? json({ ok: false, error: error }, status || 400)
    : redirectBack(request, { affiliate: "failed", reason: error });
}

// Checkboxes arrive as true (JSON) or "on"/"true"/"1"/"yes" (form);
// an unchecked box is simply absent from a form POST.
function checked(v) {
  return v === true || v === "on" || v === "true" || v === "1" ||
    v === "yes";
}

function validWebsite(s) {
  if (!s) return true; // optional; checked only when supplied
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : "https://" + s);
    return u.hostname.indexOf(".") !== -1 && u.hostname.length >= 4;
  } catch (e) { return false; }
}

function effectiveStatus(r) {
  const status = r.status || "pending";
  if (status === "approved" && r.expiry && today() > r.expiry) {
    return "expired";
  }
  return status;
}

function yearOf(r) {
  const d = r.approved_date || r.date || "";
  const y = parseInt(String(d).slice(0, 4), 10);
  return isNaN(y) ? null : y;
}

async function loadAffiliate(kv, code) {
  if (!CODE_RE.test(code)) return null;
  const raw = await kv.get("affiliate:" + code);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return fail(request, "registry_unavailable", 503);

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
  if (!body || typeof body !== "object") return fail(request, "bad_body");
  if (isLookupBody(body)) {
    const lcode = clean(body.code, 20).replace(/\s+/g, "").toUpperCase();
    const lr = await loadAffiliate(kv, lcode);
    if (!lr) return json({ found: false, code: lcode });
    return json({ found: true, code: lcode, status: effectiveStatus(lr),
      tier: lr.tier, org: lr.org, country: lr.country, date: lr.date,
      expiry: lr.expiry || null });
  }
  // Honeypot: pretend success so bots learn nothing (api/contact.js).
  if (clean(body.website_hp, 200)) {
    return wantsJson(request)
      ? json({ ok: true })
      : redirectBack(request, { affiliate: "pending" });
  }
  const org = clean(body.org, 160);
  const tier = clean(body.tier, 20).toLowerCase();
  const country = clean(body.country, 80);
  const contactName = clean(body.contact_name, 80);
  const contactEmail = clean(body.contact_email, 120).toLowerCase();
  const website = clean(body.website, 300);
  const field = clean(body.field, 160);
  const conflicts = clean(body.conflicts, 2000);
  const industryActivity = clean(body.industry_activity, 2000);
  const industryPlan = clean(body.industry_plan, 4000);
  const language = LANGS.includes(body.language) ? body.language : "en";
  // readBody() maps a form "attest" checkbox to body.attest; the join
  // form may name the commitments checkbox either way.
  const commitments = checked(body.commitments) || body.attest === true;
  const publicConsent = checked(body.public_consent);

  if (org.length < 2) return fail(request, "bad_org");
  if (!TIERS.includes(tier)) return fail(request, "bad_tier");
  if (country.length < 2) return fail(request, "bad_country");
  if (contactName.length < 2) return fail(request, "bad_contact_name");
  if (!validEmail(contactEmail)) return fail(request, "bad_contact_email");
  if (!validWebsite(website)) return fail(request, "bad_website");
  if (field.length < 2) return fail(request, "bad_field");
  if (!commitments) return fail(request, "commitments_required");
  if (conflicts.length < 2) return fail(request, "conflicts_required");
  if (tier === "industry") {
    // Industry affiliates sit behind a firewall: what they do with lead
    // and a measurable lead-reduction plan are both mandatory.
    if (industryActivity.length < 5) {
      return fail(request, "industry_activity_required");
    }
    if (industryPlan.length < 20) {
      return fail(request, "industry_plan_required");
    }
  }
  if (!(await rateOk(kv, request, "affiliate", 10))) {
    return fail(request, "rate_limited", 429);
  }
  const code = await newCode(kv, "AFF-", "affiliate:", 8);
  if (!code) return fail(request, "code_collision", 500);
  const rec = {
    code: code, org: org, tier: tier, country: country,
    contact_name: contactName, contact_email: contactEmail,
    website: website || null, field: field,
    commitments: true, conflicts: conflicts,
    industry_activity: tier === "industry" ? industryActivity : null,
    industry_plan: tier === "industry" ? industryPlan : null,
    public_consent: publicConsent, language: language,
    status: "pending", date: today(), expiry: null,
  };
  await kv.put("affiliate:" + code, JSON.stringify(rec));
  if (!wantsJson(request)) {
    return redirectBack(request, { affiliate: "pending", code: code });
  }
  return json({ ok: true, code: code, status: rec.status, tier: tier,
    note: NOTE });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const kv = registry(env);
  if (!kv) return json({ error: "registry_unavailable" }, 503);
  const params = new URL(request.url).searchParams;

  if (params.get("list") === "public") {
    const affiliates = [];
    let cursor;
    // Bounded scan: phase 1 is tens of affiliates, not thousands.
    for (let page = 0; page < 10; page++) {
      const res = await kv.list({ prefix: "affiliate:", cursor: cursor });
      const keys = (res && res.keys) || [];
      for (const k of keys) {
        const raw = await kv.get(k.name);
        if (!raw) continue;
        let r;
        try { r = JSON.parse(raw); } catch (e) { continue; }
        if (effectiveStatus(r) !== "approved") continue;
        if (r.public_consent !== true) continue;
        affiliates.push({ org: r.org, tier: r.tier, country: r.country,
          field: r.field, code: r.code, year: yearOf(r) });
      }
      if (!res || res.list_complete || !res.cursor) break;
      cursor = res.cursor;
    }
    affiliates.sort(function (a, b) {
      return String(a.org).localeCompare(String(b.org));
    });
    return json({ ok: true, count: affiliates.length,
      affiliates: affiliates });
  }

  if (params.has("badge")) {
    const code = clean(params.get("badge"), 20)
      .replace(/\s+/g, "").toUpperCase();
    const r = await loadAffiliate(kv, code);
    if (!r) {
      return json({ found: false, badge: false, code: code,
        status: "not_found" });
    }
    if (effectiveStatus(r) !== "approved") {
      return json({ found: false, badge: false, code: code,
        status: "not_approved", affiliate_status: effectiveStatus(r) });
    }
    return json({ found: true, badge: true, org: r.org, tier: r.tier,
      code: code, year: yearOf(r), verify_url: VERIFY_BASE + code,
      note: "Programme Affiliate badge. Affiliation is not an " +
        "endorsement of this organisation or any product." });
  }

  const code = clean(params.get("code"), 20)
    .replace(/\s+/g, "").toUpperCase();
  const r = await loadAffiliate(kv, code);
  if (!r) return json({ found: false, code: code });
  return json({ found: true, code: code, status: effectiveStatus(r),
    tier: r.tier, org: r.org, country: r.country, date: r.date,
    expiry: r.expiry || null });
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
