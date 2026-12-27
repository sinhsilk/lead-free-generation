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
  ESGF: { faculty: "ESG", name: "ESG Foundations", accent: "#14532d" },
  SRGI: { faculty: "ESG", name: "Sustainability Reporting with GRI and ISSB", accent: "#14532d" },
  GHG12: { faculty: "CAR", name: "Greenhouse Gas Inventory: Scope 1 and 2", accent: "#7c2d12" },
  CCOI: { faculty: "CAR", name: "Carbon Credits and Offset Integrity", accent: "#7c2d12" },
  CBAMX: { faculty: "CAR", name: "CBAM Compliance for Exporters", accent: "#7c2d12" },
  S3VC: { faculty: "CAR", name: "Scope 3 Value Chain Carbon Accounting", accent: "#7c2d12", level: "practitioner" },
  DMAT: { faculty: "ESG", name: "Double Materiality Assessment for Sustainability Reporting", accent: "#14532d", level: "practitioner" },
  ESGD: { faculty: "ESG", name: "ESG Data Governance and Assurance Readiness", accent: "#14532d", level: "practitioner" },
  NZTP: { faculty: "CAR", name: "Net Zero Transition Planning", accent: "#7c2d12", level: "coordinator" },
  CEPR: { faculty: "WST", name: "Circular Economy and Extended Producer Responsibility (EPR)", accent: "#5a3d1e", level: "practitioner" },
  SHWM: { faculty: "WST", name: "Solid and Hazardous Waste Management", accent: "#5a3d1e", level: "practitioner" },
  WSWC: { faculty: "ENV", name: "Water Stewardship and Wastewater Compliance", accent: "#0f766e", level: "practitioner" },
  AQEC: { faculty: "ENV", name: "Air Quality and Industrial Emissions Control", accent: "#0f766e", level: "practitioner" },
  EMS14: { faculty: "ENV", name: "Environmental Management Systems: ISO 14001 in Practice", accent: "#0f766e", level: "practitioner" },
  PFAS: { faculty: "ENV", name: "Hazardous Chemicals, PFAS and Safer Substitution", accent: "#0f766e", level: "practitioner" },
  EIAP: { faculty: "ENV", name: "Environmental Impact Assessment (EIA) in Practice", accent: "#0f766e", level: "practitioner" },
  OHS45: { faculty: "BAT", name: "Occupational Health and Safety Management: ISO 45001 in Practice", accent: "#3a3a3a", level: "practitioner" },
  ENM50: { faculty: "ENE", name: "Energy Efficiency and Energy Management: ISO 50001 in Practice", accent: "#b45309", level: "practitioner" },
  RENF: { faculty: "ENE", name: "Renewable Energy Project Foundations", accent: "#b45309", level: "foundation" },
  ADAPT: { faculty: "ENE", name: "Climate Adaptation and Resilience Planning", accent: "#b45309", level: "coordinator" },
  GFIN: { faculty: "ESG", name: "Green Finance Foundations", accent: "#14532d", level: "foundation" },
  TNFD: { faculty: "ENV", name: "Biodiversity and Nature-Related Disclosure Foundations (TNFD)", accent: "#0f766e", level: "foundation" },
  PLAST: { faculty: "WST", name: "Plastics, Marine Litter and Ocean Protection", accent: "#5a3d1e", level: "foundation" },
  SUP3: { faculty: "CAR", name: "Supplier Engagement for Scope 3 Reduction", accent: "#7c2d12", level: "coordinator" },
  PCFL: { faculty: "CAR", name: "Product Carbon Footprint and Life Cycle Assessment (LCA)", accent: "#7c2d12", level: "practitioner" },
  LEAP: { faculty: "GIS", name: "Biodiversity Assessment and TNFD LEAP in Practice", accent: "#0f4c4c", level: "practitioner" },
  NBSW: { faculty: "ENV", name: "Nature-Based Solutions for Climate and Water", accent: "#0f766e", level: "coordinator" },
  SOIL: { faculty: "ENV", name: "Soil Protection and Contaminated Land Management", accent: "#0f766e", level: "practitioner" },
  NVAC: { faculty: "ENV", name: "Noise and Vibration Assessment and Control", accent: "#0f766e", level: "foundation" },
  SAFS: { faculty: "ENV", name: "Sustainable Agriculture and Food Systems", accent: "#0f766e", level: "practitioner" },
  GBEC: { faculty: "ENE", name: "Green Buildings and Embodied Carbon", accent: "#b45309", level: "practitioner" },
  GTFD: { faculty: "ENE", name: "Green Transport and Fleet Decarbonisation", accent: "#b45309", level: "practitioner" },
  REPC: { faculty: "ENE", name: "Renewable Energy Project Coordination", accent: "#b45309", level: "coordinator" },
  GFBL: { faculty: "ESG", name: "Green Finance in Practice: Taxonomies, Bonds and Loans", accent: "#14532d", level: "practitioner" },
  CRFI: { faculty: "ESG", name: "Climate Risk Scenario Analysis and Financial Impact", accent: "#14532d", level: "coordinator" },
  SEAE: { faculty: "ENV", name: "Strategic Environmental Assessment and EIA Coordination", accent: "#0f766e", level: "coordinator" },
  IEHS: { faculty: "ESG", name: "Integrated EHS Management Systems (ISO 14001, ISO 45001 and ISO 50001)", accent: "#14532d", level: "coordinator" },
  WTRC: { faculty: "ENV", name: "Water Risk and Watershed Coordination", accent: "#0f766e", level: "coordinator" },
  CHCC: { faculty: "ENV", name: "Chemical Safety and Regulatory Compliance Coordination", accent: "#0f766e", level: "coordinator" },
  CDIS: { faculty: "WST", name: "Circular Design and Industrial Symbiosis", accent: "#5a3d1e", level: "coordinator" },
  EMLQ: { faculty: "GIS", name: "Environmental Monitoring, Sampling and Laboratory Quality Assurance", accent: "#0f4c4c", level: "practitioner" },
  VNLD: { faculty: "ENV", name: "Protecting Viet Nam's Children from Lead: Recognising Lead Sources and Safe Action", accent: "#0f766e", level: "foundation",
    country: "VN", lang: "vi", name_vi: "Bảo vệ trẻ em Việt Nam khỏi chì — Đào tạo nhận diện nguồn chì và hành động an toàn",
    cert_title_vi: "Chứng nhận hoàn thành chương trình Bảo vệ trẻ em Việt Nam khỏi chì — Đào tạo nhận diện nguồn chì và hành động an toàn" }, // vn-programme-20261227
  LSSK: { faculty: "EDU", name: "Lead-Safe Schools and Kindergartens", accent: "#1e4d3a", level: "foundation",
    country: "VN", lang: "vi", name_vi: "Trường học và trường mầm non an toàn với chì",
    cert_title_vi: "Chứng nhận hoàn thành chương trình Trường học và trường mầm non an toàn với chì" }, // vn3-programmes-20261227
  ULAB: { faculty: "BAT", name: "Used Lead-Acid Battery Collection, Storage and Transport Safety", accent: "#3a3a3a", level: "foundation",
    country: "VN", lang: "vi", name_vi: "An toàn thu gom, lưu trữ và vận chuyển ắc quy chì-axit đã qua sử dụng",
    cert_title_vi: "Chứng nhận hoàn thành chương trình An toàn thu gom, lưu trữ và vận chuyển ắc quy chì-axit đã qua sử dụng" }, // vn3-programmes-20261227
  LPHR: { faculty: "ENE", name: "Lead Paint and Lead-Safe Home Renovation", accent: "#b45309", level: "foundation",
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
