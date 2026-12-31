// Canonical Academy programme + certificate naming (17/12/2026).
// Every programme issues its OWN named certificate: 7 faculties x 5 levels
// (35 names), 6 pathways, 3 open-course tracks. Certificate titles are
// always in English, whatever the interface language. A code is valid
// only because its record exists in the registry KV.
export const FACULTIES = {
  CHD: { name: "Child Health & Lead Poisoning Prevention", accent: "#16283f" },
  EDU: { name: "Community Education & Lead-Safe Schools", accent: "#1e4d3a" },
  BAT: { name: "Lead Battery Life Cycle, Safe Recycling & Occupational Safety", accent: "#3a3a3a" },
  WST: { name: "Waste Management, EPR & Local Environmental Policy", accent: "#5a3d1e" },
  GIS: { name: "Data, GIS & Environmental Exposure Monitoring", accent: "#0f4c4c" },
  RES: { name: "Scientific Research, Writing & Evidence Communication", accent: "#3d2b56" },
  NPO: { name: "Nonprofit Leadership, Ethical Fundraising & Programme Management", accent: "#5c1f2e" },
  ESG: { name: "ESG, Sustainability Reporting & Climate Governance", accent: "#14532d" },
  CAR: { name: "Carbon, Climate & Energy", accent: "#7c2d12" },
  ENV: { name: "Environment, Pollution Control & Public Health", accent: "#0f766e" },
  ENE: { name: "Energy, Climate Resilience & Built Environment", accent: "#b45309" },
};

// Named Foundation programmes (ESG/Carbon wave 1): own bank, own
// certificate title, own code segment. Never a generic title.
export const NAMED_PROGRAMMES = {
  ESGF: { faculty: "ESG", slug: "esg-foundations", name: "ESG Foundations", accent: "#14532d" },
  SRGI: { faculty: "ESG", slug: "sustainability-reporting-gri-issb", name: "Sustainability Reporting with GRI and ISSB", accent: "#14532d" },
  GHG12: { faculty: "CAR", slug: "greenhouse-gas-inventory-scope-1-2", name: "Greenhouse Gas Inventory: Scope 1 and 2", accent: "#7c2d12" },
  CCOI: { faculty: "CAR", slug: "carbon-credits-offset-integrity", name: "Carbon Credits and Offset Integrity", accent: "#7c2d12" },
  CBAMX: { faculty: "CAR", slug: "cbam-compliance-exporters", name: "CBAM Compliance for Exporters", accent: "#7c2d12" },
  S3VC: { faculty: "CAR", slug: "scope-3-value-chain-carbon-accounting", name: "Scope 3 Value Chain Carbon Accounting", accent: "#7c2d12", level: "practitioner" },
  DMAT: { faculty: "ESG", slug: "double-materiality-assessment-sustainability-reporting", name: "Double Materiality Assessment for Sustainability Reporting", accent: "#14532d", level: "practitioner" },
  ESGD: { faculty: "ESG", slug: "esg-data-governance-assurance-readiness", name: "ESG Data Governance and Assurance Readiness", accent: "#14532d", level: "practitioner" },
  NZTP: { faculty: "CAR", slug: "net-zero-transition-planning", name: "Net Zero Transition Planning", accent: "#7c2d12", level: "coordinator" },
  CEPR: { faculty: "WST", slug: "circular-economy-extended-producer-responsibility", name: "Circular Economy and Extended Producer Responsibility (EPR)", accent: "#5a3d1e", level: "practitioner" },
  SHWM: { faculty: "WST", slug: "solid-and-hazardous-waste-management", name: "Solid and Hazardous Waste Management", accent: "#5a3d1e", level: "practitioner" },
  WSWC: { faculty: "ENV", slug: "water-stewardship-wastewater-compliance", name: "Water Stewardship and Wastewater Compliance", accent: "#0f766e", level: "practitioner" },
  AQEC: { faculty: "ENV", slug: "air-quality-industrial-emissions-control", name: "Air Quality and Industrial Emissions Control", accent: "#0f766e", level: "practitioner" },
  EMS14: { faculty: "ENV", slug: "environmental-management-systems-iso-14001", name: "Environmental Management Systems: ISO 14001 in Practice", accent: "#0f766e", level: "practitioner" },
  PFAS: { faculty: "ENV", slug: "hazardous-chemicals-pfas-safer-substitution", name: "Hazardous Chemicals, PFAS and Safer Substitution", accent: "#0f766e", level: "practitioner" },
  EIAP: { faculty: "ENV", slug: "environmental-impact-assessment-eia-in-practice", name: "Environmental Impact Assessment (EIA) in Practice", accent: "#0f766e", level: "practitioner" },
  OHS45: { faculty: "BAT", slug: "occupational-health-safety-management-iso-45001", name: "Occupational Health and Safety Management: ISO 45001 in Practice", accent: "#3a3a3a", level: "practitioner" },
  ENM50: { faculty: "ENE", slug: "energy-efficiency-energy-management-iso-50001", name: "Energy Efficiency and Energy Management: ISO 50001 in Practice", accent: "#b45309", level: "practitioner" },
  RENF: { faculty: "ENE", slug: "renewable-energy-project-foundations", name: "Renewable Energy Project Foundations", accent: "#b45309", level: "foundation" },
  ADAPT: { faculty: "ENE", slug: "climate-adaptation-resilience-planning", name: "Climate Adaptation and Resilience Planning", accent: "#b45309", level: "coordinator" },
  GFIN: { faculty: "ESG", slug: "green-finance-foundations", name: "Green Finance Foundations", accent: "#14532d", level: "foundation" },
  TNFD: { faculty: "ENV", slug: "biodiversity-nature-related-disclosure-tnfd", name: "Biodiversity and Nature-Related Disclosure Foundations (TNFD)", accent: "#0f766e", level: "foundation" },
  PLAST: { faculty: "WST", slug: "plastics-marine-litter-ocean-protection", name: "Plastics, Marine Litter and Ocean Protection", accent: "#5a3d1e", level: "foundation" },
  SUP3: { faculty: "CAR", slug: "supplier-engagement-for-scope-3-reduction", name: "Supplier Engagement for Scope 3 Reduction", accent: "#7c2d12", level: "coordinator" },
  PCFL: { faculty: "CAR", slug: "product-carbon-footprint-and-life-cycle-assessment-lca", name: "Product Carbon Footprint and Life Cycle Assessment (LCA)", accent: "#7c2d12", level: "practitioner" },
  LEAP: { faculty: "GIS", slug: "biodiversity-assessment-and-tnfd-leap-in-practice", name: "Biodiversity Assessment and TNFD LEAP in Practice", accent: "#0f4c4c", level: "practitioner" },
  NBSW: { faculty: "ENV", slug: "nature-based-solutions-for-climate-and-water", name: "Nature-Based Solutions for Climate and Water", accent: "#0f766e", level: "coordinator" },
  SOIL: { faculty: "ENV", slug: "soil-protection-and-contaminated-land-management", name: "Soil Protection and Contaminated Land Management", accent: "#0f766e", level: "practitioner" },
  NVAC: { faculty: "ENV", slug: "noise-and-vibration-assessment-and-control", name: "Noise and Vibration Assessment and Control", accent: "#0f766e", level: "foundation" },
  SAFS: { faculty: "ENV", slug: "sustainable-agriculture-and-food-systems", name: "Sustainable Agriculture and Food Systems", accent: "#0f766e", level: "practitioner" },
  GBEC: { faculty: "ENE", slug: "green-buildings-and-embodied-carbon", name: "Green Buildings and Embodied Carbon", accent: "#b45309", level: "practitioner" },
  GTFD: { faculty: "ENE", slug: "green-transport-and-fleet-decarbonisation", name: "Green Transport and Fleet Decarbonisation", accent: "#b45309", level: "practitioner" },
  REPC: { faculty: "ENE", slug: "renewable-energy-project-coordination", name: "Renewable Energy Project Coordination", accent: "#b45309", level: "coordinator" },
  GFBL: { faculty: "ESG", slug: "green-finance-practice-taxonomies-bonds-loans", name: "Green Finance in Practice: Taxonomies, Bonds and Loans", accent: "#14532d", level: "practitioner" },
  CRFI: { faculty: "ESG", slug: "climate-risk-scenario-analysis-financial-impact", name: "Climate Risk Scenario Analysis and Financial Impact", accent: "#14532d", level: "coordinator" },
  SEAE: { faculty: "ENV", slug: "strategic-environmental-assessment-eia-coordination", name: "Strategic Environmental Assessment and EIA Coordination", accent: "#0f766e", level: "coordinator" },
  IEHS: { faculty: "ESG", slug: "integrated-ehs-management-systems-iso-14001-45001-50001", name: "Integrated EHS Management Systems (ISO 14001, ISO 45001 and ISO 50001)", accent: "#14532d", level: "coordinator" },
  WTRC: { faculty: "ENV", slug: "water-risk-watershed-coordination", name: "Water Risk and Watershed Coordination", accent: "#0f766e", level: "coordinator" },
  CHCC: { faculty: "ENV", slug: "chemical-safety-regulatory-compliance-coordination", name: "Chemical Safety and Regulatory Compliance Coordination", accent: "#0f766e", level: "coordinator" },
  CDIS: { faculty: "WST", slug: "circular-design-industrial-symbiosis", name: "Circular Design and Industrial Symbiosis", accent: "#5a3d1e", level: "coordinator" },
  EMLQ: { faculty: "GIS", slug: "environmental-monitoring-sampling-laboratory-qa", name: "Environmental Monitoring, Sampling and Laboratory Quality Assurance", accent: "#0f4c4c", level: "practitioner" },
  VNLD: { faculty: "ENV", slug: "viet-nam-bao-ve-tre-em-khoi-chi", name: "Protecting Viet Nam's Children from Lead: Recognising Lead Sources and Safe Action", accent: "#0f766e", level: "foundation",
    country: "VN", lang: "vi", name_vi: "Bảo vệ trẻ em Việt Nam khỏi chì — Đào tạo nhận diện nguồn chì và hành động an toàn",
    cert_title_vi: "Chứng nhận hoàn thành chương trình Bảo vệ trẻ em Việt Nam khỏi chì — Đào tạo nhận diện nguồn chì và hành động an toàn" }, // vn-programme-20261227
  LSSK: { faculty: "EDU", slug: "truong-hoc-mam-non-an-toan-chi", name: "Lead-Safe Schools and Kindergartens", accent: "#1e4d3a", level: "foundation",
    country: "VN", lang: "vi", name_vi: "Trường học và trường mầm non an toàn với chì",
    cert_title_vi: "Chứng nhận hoàn thành chương trình Trường học và trường mầm non an toàn với chì" }, // vn3-programmes-20261227
  ULAB: { faculty: "BAT", slug: "an-toan-thu-gom-luu-tru-van-chuyen-ac-quy-chi", name: "Used Lead-Acid Battery Collection, Storage and Transport Safety", accent: "#3a3a3a", level: "foundation",
    country: "VN", lang: "vi", name_vi: "An toàn thu gom, lưu trữ và vận chuyển ắc quy chì-axit đã qua sử dụng",
    cert_title_vi: "Chứng nhận hoàn thành chương trình An toàn thu gom, lưu trữ và vận chuyển ắc quy chì-axit đã qua sử dụng" }, // vn3-programmes-20261227
  LPHR: { faculty: "ENE", slug: "son-chi-cai-tao-nha-an-toan", name: "Lead Paint and Lead-Safe Home Renovation", accent: "#b45309", level: "foundation",
    country: "VN", lang: "vi", name_vi: "Sơn chì và cải tạo nhà an toàn với chì",
    cert_title_vi: "Chứng nhận hoàn thành chương trình Sơn chì và cải tạo nhà an toàn với chì" }, // vn3-programmes-20261227
};
export function namedCertTitle(code) {
  const lv = NAMED_PROGRAMMES[code].level;
  const pre = lv === "practitioner" ? "Practitioner Certificate in "
    : lv === "coordinator" ? "Coordinator Certificate in "
    : "Certificate in ";
  return pre + NAMED_PROGRAMMES[code].name;
}


// cert-bilingual-en-vi-20261227: a Viet Nam country programme declares
// country: "VN" plus name_vi / cert_title_vi on its NAMED_PROGRAMMES
// entry. Its lessons, exam and page stay Vietnamese only, but the
// certificate face is bilingual English-Vietnamese (thay chot 12:03
// 27/12/2026). certFaceFieldsForProgramme returns the record fields the
// issuer must store so every later render (dashboard, verify) keeps the
// bilingual face; {} for every other programme.
export function certFaceFieldsForProgramme(code) {
  const p = NAMED_PROGRAMMES[code];
  if (!p || p.country !== "VN") return {};
  return { country: "VN", cert_bilingual: "en-vi",
    programme_vi: p.name_vi || null, cert_title_vi: p.cert_title_vi || null };
}

// level slug -> code segment, display level, validity years, previous level
export const LEVELS = {
  foundation:   { code: "FND", label: "Foundation", years: 3, prev: null },
  practitioner: { code: "PRC", label: "Practitioner", years: 3, prev: "foundation" },
  lead:         { code: "COO", label: "Coordinator / Lead", years: 3, prev: "practitioner" },
  trainer:      { code: "TRA", label: "Trainer / Assessor", years: 2, prev: "lead" },
  advanced:     { code: "ADV", label: "Advanced", years: 3, prev: "trainer" },
};
export const LEVEL_BY_CODE = {};
for (const [slug, v] of Object.entries(LEVELS)) LEVEL_BY_CODE[v.code] = slug;

// The 35 standard certificate names (faculty x level). EDU Practitioner is
// the Educator Certificate; every other name carries its faculty programme.
export function facultyCertTitle(faculty, levelSlug) {
  const prog = FACULTIES[faculty] ? FACULTIES[faculty].name : faculty;
  if (levelSlug === "practitioner" && faculty === "EDU")
    return "Educator Certificate in " + prog;
  const label = LEVELS[levelSlug] ? LEVELS[levelSlug].label : levelSlug;
  return label + " Certificate in " + prog;
}
export const CERT_NAMES = {};
for (const f of Object.keys(FACULTIES)) {
  CERT_NAMES[f] = {};
  for (const l of Object.keys(LEVELS)) CERT_NAMES[f][l] = facultyCertTitle(f, l);
}

// Pathways: required constituent Foundation faculties (must be valid, in
// the same name) + a server-graded integrative assessment. Optional
// faculties are recommended stages, not required for the certificate.
export const PATHWAYS = {
  LSS: { name: "Lead-Safe School Pathway", slug: "lead-safe-schools",
         faculties: ["EDU", "CHD"], optional: ["GIS"], accent: "#1e4d3a" },
  LFF: { name: "Lead-Free Family Pathway", slug: "parents-families",
         faculties: ["CHD", "EDU"], optional: [], accent: "#16283f" },
  PVO: { name: "Provincial Officer Pathway", slug: "provincial-officers",
         faculties: ["WST", "CHD", "GIS", "EDU"], optional: [], accent: "#5a3d1e" },
  SRE: { name: "Safe Recycling Enterprise Pathway", slug: "safe-recycling-enterprises",
         faculties: ["BAT", "WST"], optional: [], accent: "#3a3a3a" },
  YRS: { name: "Young Researcher Pathway", slug: "young-researchers",
         faculties: ["RES", "GIS", "CHD"], optional: [], accent: "#3d2b56" },
  CAM: { name: "Community Ambassador Pathway", slug: "community-ambassadors",
         faculties: ["CHD", "EDU"], optional: ["NPO"], accent: "#5c1f2e" },
};
export function pathwayCertTitle(code) {
  return PATHWAYS[code].name + " Completion Certificate";
}

// Open-course tracks (/learn/): own server assessment + registry record.
export const TRACKS = {
  PAR: { name: "Parents & Community Track", track: "Track 1 — Parents & community",
         faculties: ["CHD"], accent: "#16283f" },
  TEA: { name: "Teachers & Local Officers Track", track: "Track 2 — Teachers & local officers",
         faculties: ["EDU"], accent: "#1e4d3a" },
  JOU: { name: "Journalists & Communicators Track", track: "Track 3 — Journalists & communicators",
         faculties: ["RES", "CHD"], accent: "#3d2b56" },
};
export function trackCertTitle(code) {
  return "Open Course Completion Certificate — " + TRACKS[code].name;
}

const FAC = Object.keys(FACULTIES).join("|");
const PWY = Object.keys(PATHWAYS).join("|");
const TRK = Object.keys(TRACKS).join("|");
const NAMED = Object.keys(NAMED_PROGRAMMES).join("|");
export const CERT_RE = new RegExp(
  "^LFG-(?:(?:" + FAC + ")-\\d{8}-(?:FND|PRC|COO|TRA|ADV)" +
  "|(?:BAT|CAR|EDU|ENE|ENV|ESG|GIS|WST)-(?:" + NAMED + ")-\\d{8}-(?:FND|PRC|COO)" +
  "|(?:" + PWY + ")-\\d{8}-PWY" +
  "|(?:" + TRK + ")-\\d{8}-TRK)-[A-Z2-9]{8}$");
export const FOUNDATION_RE = new RegExp(
  "^LFG-(" + FAC + ")-\\d{8}-FND-[A-Z2-9]{8}$");

// Parse a certificate code into {kind, programmeCode, levelSlug} or null.
export function parseCode(code) {
  const nm = /^LFG-(BAT|CAR|EDU|ENE|ENV|ESG|GIS|WST)-([A-Z0-9]+)-\d{8}-(FND|PRC|COO)-[A-Z2-9]{8}$/.exec(code || "");
  if (nm && CERT_RE.test(code) && NAMED_PROGRAMMES[nm[2]] && NAMED_PROGRAMMES[nm[2]].faculty === nm[1] && ({ foundation: "FND", practitioner: "PRC", coordinator: "COO" }[NAMED_PROGRAMMES[nm[2]].level || "foundation"] === nm[3]))
    return { kind: "programme", programmeCode: nm[2], faculty: nm[1], levelSlug: NAMED_PROGRAMMES[nm[2]].level || "foundation" };
  const m = /^LFG-([A-Z]{3})-\d{8}-([A-Z]{3})-[A-Z2-9]{8}$/.exec(code || "");
  if (!m || !CERT_RE.test(code)) return null;
  const [, pc, lc] = m;
  if (lc === "PWY") return { kind: "pathway", programmeCode: pc, levelSlug: "pathway" };
  if (lc === "TRK") return { kind: "track", programmeCode: pc, levelSlug: "track" };
  return { kind: "faculty", programmeCode: pc, levelSlug: LEVEL_BY_CODE[lc] };
}

// Certificate title for a registry record, deriving it for older records
// that predate the cert_title field. Legacy pre-Academy records (no
// faculty/programme fields) are named as legacy, never as a faculty award.
export function certTitleFor(record, code) {
  if (record && record.cert_title) return record.cert_title;
  const p = parseCode(code || (record && record.code) || "");
  if (!p) return "Lead-Free Generation Academy Certificate";
  if (p.kind === "programme") return namedCertTitle(p.programmeCode);
  if (p.kind === "pathway") return pathwayCertTitle(p.programmeCode);
  if (p.kind === "track") return trackCertTitle(p.programmeCode);
  if (!record || !record.faculty || !record.programme)
    return "Foundation Certificate (pre-Academy legacy record)";
  return facultyCertTitle(p.programmeCode, p.levelSlug);
}

export function accentFor(record, code) {
  if (record && record.accent) return record.accent;
  const p = parseCode(code || "");
  if (!p) return "#16283f";
  const table = p.kind === "pathway" ? PATHWAYS
    : p.kind === "track" ? TRACKS
    : p.kind === "programme" ? NAMED_PROGRAMMES : FACULTIES;
  return (table[p.programmeCode] || {}).accent || "#16283f";
}

// Name comparison for constituent/previous certificates: case, spacing,
// punctuation and diacritics-insensitive (Vietnamese names included).
export function normalizeName(s) {
  return String(s || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/Đ/g, "D")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
export function sameName(a, b) {
  const x = normalizeName(a), y = normalizeName(b);
  return x.length >= 2 && x === y;
}

export function isExpired(record, todayIso) {
  return !!(record && record.expiry && todayIso > record.expiry);
}
export function recordUsable(record, todayIso) {
  return !!record && (!record.status || record.status === "valid") &&
    !isExpired(record, todayIso);
}

// ---------- examination blueprint + eligibility helpers (31/12/2026) ----------
// Canonical paper blueprint the server actually draws. Question banks are
// tagged by module and safety only; they carry NO learning-outcome tag, so
// no outcome distribution (the old "LO1 8 / LO2 8 / LO3 7 / LO4 7" claim on
// programme pages) can be honoured or verified from the bank. The honest
// published claim is this module blueprint: Foundation 30 questions,
// 5 per module; Practitioner/Coordinator 40 questions, 7/7/7/7/6/6 per
// module; in both cases exactly 6 safety/ethics questions, one per module,
// all of which must be answered correctly.
export const EXAM_BLUEPRINT = {
  foundation:   { total: 30, perModule: [5, 5, 5, 5, 5, 5], safety: 6, minutes: 30 },
  practitioner: { total: 40, perModule: [7, 7, 7, 7, 6, 6], safety: 6, minutes: 45 },
  coordinator:  { total: 40, perModule: [7, 7, 7, 7, 6, 6], safety: 6, minutes: 45 },
};
export function blueprintForLevel(level) {
  return EXAM_BLUEPRINT[level] || EXAM_BLUEPRINT.foundation;
}
export function programmeLevel(code) {
  const p = NAMED_PROGRAMMES[code];
  return p ? (p.level || "foundation") : null;
}
// A named Practitioner/Coordinator examination may only be sat by a
// candidate who already holds a valid Foundation certificate in the same
// faculty (published prerequisite). Returns that faculty, or null when no
// Foundation prerequisite applies (Foundation programme / faculty exam).
export function foundationFacultyRequired(code) {
  const lv = programmeLevel(code);
  return lv && lv !== "foundation" ? NAMED_PROGRAMMES[code].faculty : null;
}
// Registry record that counts as the Foundation prerequisite: valid,
// unexpired, Foundation level, same faculty. A named Foundation programme
// certificate in that faculty counts, as does the faculty Foundation
// certificate. Pathway/track records and pending_portfolio records do not.
export function isUsableFoundationRecord(record, faculty, todayIso) {
  if (!recordUsable(record, todayIso)) return false;
  if (record.faculty !== faculty) return false;
  if (record.kind === "pathway" || record.kind === "track") return false;
  if (record.level_slug) return record.level_slug === "foundation";
  if (record.level) return record.level === "Foundation";
  return record.kind === "faculty"; // legacy faculty record without level fields
}
// Page whose lesson checklist records learning completion for an exam:
// the named programme page, or the faculty page for a faculty examination.
// Progress is stored per account under the page pathname (any language
// prefix), with verified = server-checked lesson indexes 0..5.
export function learningPathFor(programme, faculty) {
  const p = programme ? NAMED_PROGRAMMES[programme] : null;
  if (p && p.slug) return "/academy/programmes/" + p.slug + "/";
  return "/academy/" + String(faculty || "").toLowerCase() + "/";
}
const LANG_PREFIX_RE = /^\/(?:vi|es|pt|fr|id|ar|ur|hi|bn|ru|zh)(?=\/)/;
export function stripLangPrefix(path) {
  return typeof path === "string" ? path.replace(LANG_PREFIX_RE, "") : path;
}
// Server-verified module indexes of a progress entry (31/12/2026).
// A module index counts as complete ONLY when the server recorded it
// in `verified` after grading that module's two end-of-module
// lesson-check questions both correct (see _lib/module-check.js). The legacy `done`
// list was the learner's own declaration -- progress_save used to
// accept done[0..5] for any valid programme path, so a self-declared
// tick opened the learning gate with no evidence of learning. `done`
// is now kept only as a display mirror of `verified`; an entry with
// done but no verified (legacy or forged) completes nothing.
export function verifiedIndexes(entry, lessons) {
  const need = lessons || 6;
  const out = new Set();
  if (entry && Array.isArray(entry.verified))
    for (const n of entry.verified)
      if (Number.isInteger(n) && n >= 0 && n < need) out.add(n);
  return Array.from(out).sort((a, b) => a - b);
}
export function progressComplete(progress, path, lessons) {
  const need = lessons || 6;
  const done = new Set();
  for (const [key, entry] of Object.entries(progress || {})) {
    if (key.replace(LANG_PREFIX_RE, "") !== path) continue;
    for (const n of verifiedIndexes(entry, need)) done.add(n);
  }
  const missing = [];
  for (let i = 0; i < need; i++) if (!done.has(i)) missing.push(i);
  return { complete: missing.length === 0,
    done: Array.from(done).sort((a, b) => a - b), missing };
}

function shuffledCopy(a, random) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
// Draw one paper exactly to EXAM_BLUEPRINT: one safety question per module
// (exactly 6 safety in total, never more), the rest non-safety, module
// quotas as published. If a module's bank has too few non-safety questions
// to fill its quota (VNLD module 4 and ULAB modules 2/4 today), the
// shortfall is filled with non-safety questions from other modules rather
// than extra safety questions, so the safety count stays at the published
// 6; perModuleCounts then shows the deviation for those banks. Returns
// null when the bank cannot meet the blueprint at all (a module with no
// safety question, or too few non-safety questions overall) so the caller
// fails closed instead of issuing a short or safety-light paper.
export function pickExamPaper(bank, level, random) {
  const bp = blueprintForLevel(level);
  const rand = typeof random === "function" ? random : Math.random;
  if (!Array.isArray(bank)) return null;
  const picked = [], leftover = [];
  let shortfall = 0;
  for (let m = 1; m <= 6; m++) {
    const inMod = bank.filter((q) => q && q.module === m);
    const safety = shuffledCopy(inMod.filter((q) => q.safety), rand);
    const rest = shuffledCopy(inMod.filter((q) => !q.safety), rand);
    if (!safety.length) return null;
    const wantRest = bp.perModule[m - 1] - 1;
    picked.push(safety[0], ...rest.slice(0, wantRest));
    shortfall += Math.max(0, wantRest - rest.length);
    leftover.push(...rest.slice(wantRest));
  }
  if (shortfall > leftover.length) return null;
  if (shortfall) picked.push(...shuffledCopy(leftover, rand).slice(0, shortfall));
  const ids = new Set(picked.map((q) => q.id));
  const safetyCount = picked.filter((q) => q.safety).length;
  if (picked.length !== bp.total || ids.size !== bp.total ||
      safetyCount !== bp.safety) return null;
  const perModuleCounts = [0, 0, 0, 0, 0, 0];
  for (const q of picked) perModuleCounts[q.module - 1]++;
  return { questions: shuffledCopy(picked, rand), blueprint: bp,
    safetyCount, perModuleCounts };
}

// ---------- valid learning-progress paths (31/12/2026) ----------
// Module ticks may only be recorded for a real programme page: a
// faculty page, a named-programme page (both via learningPathFor), or
// a pathway page, each with an optional language prefix and module
// indexes 0..5 (six modules). Anything else (catalogue, dashboard,
// home-page self-check, invented slugs) is not learning progress and
// must never be stored as such. A tick itself is no longer accepted
// from the client at all: progress_save ignores client-sent
// done/verified lists, and the only writer of a verified tick is the
// server-graded end-of-module lesson check (_lib/module-check.js),
// which draws two questions from the lesson pool for that
// programme/module -- a pool separate from the examination banks.
export const LEARNING_PATHS = [
  ...Object.keys(FACULTIES).map((f) => learningPathFor(null, f)),
  ...Object.keys(NAMED_PROGRAMMES).map((c) => learningPathFor(c, null)),
  ...Object.values(PATHWAYS).map((p) => "/academy/pathways/" + p.slug + "/"),
];
const LEARNING_PATH_SET = new Set(LEARNING_PATHS);
export function isLearningPath(path) {
  if (typeof path !== "string") return false;
  return LEARNING_PATH_SET.has(path.replace(LANG_PREFIX_RE, ""));
}
export const MODULE_INDEX_MAX = 5;

// Reverse map: learning path -> what it teaches, for the module check.
// {kind:"programme", code, faculty} | {kind:"faculty", code:faculty} |
// {kind:"pathway", code, faculties}. Null for any non-learning path.
const LEARNING_TARGETS = {};
for (const f of Object.keys(FACULTIES))
  LEARNING_TARGETS[learningPathFor(null, f)] = { kind: "faculty", code: f, faculty: f };
for (const [code, p] of Object.entries(NAMED_PROGRAMMES))
  LEARNING_TARGETS[learningPathFor(code, null)] =
    { kind: "programme", code, faculty: p.faculty };
for (const [code, p] of Object.entries(PATHWAYS))
  LEARNING_TARGETS["/academy/pathways/" + p.slug + "/"] =
    { kind: "pathway", code, faculties: p.faculties.slice() };
export function learningTargetForPath(path) {
  if (typeof path !== "string") return null;
  return LEARNING_TARGETS[path.replace(LANG_PREFIX_RE, "")] || null;
}
// Open-course track learning gate: a track's constituent faculty
// pages, all six server-verified modules each (TRACKS[code].faculties).
export function trackLearningPaths(code) {
  const t = TRACKS[code];
  return t ? t.faculties.map((f) => learningPathFor(null, f)) : [];
}
