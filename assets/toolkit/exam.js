/* Lead-Free Generation online examination + certificate (17/12/2026).
   Mock exam runs in the browser with a public practice bank. The official
   examination is graded on the server: questions come from
   /api/exam/start without answers, answers go to /api/exam/submit, and the
   certificate number is issued by the server and kept in the registry
   that /verify/ looks up. No child data is collected. */
(function () {
  "use strict";
  var cfgEl = document.getElementById("lfg-exam-config");
  if (!cfgEl) return;
  var CFG = JSON.parse(cfgEl.textContent);
  var T = CFG.t, LANG = CFG.lang;
  var root = document.getElementById("lfg-exam");
  var bank = null, session = null, timer = null;
  var FACULTY_NAMES = {"CHD": "Child Health & Lead Poisoning Prevention", "EDU": "Community Education & Lead-Safe Schools", "BAT": "Lead Battery Life Cycle, Safe Recycling & Occupational Safety", "WST": "Waste Management, EPR & Local Environmental Policy", "GIS": "Data, GIS & Environmental Exposure Monitoring", "RES": "Scientific Research, Writing & Evidence Communication", "NPO": "Nonprofit Leadership, Ethical Fundraising & Programme Management", "ESGF": "ESG Foundations", "SRGI": "Sustainability Reporting with GRI and ISSB", "GHG12": "Greenhouse Gas Inventory: Scope 1 and 2", "CCOI": "Carbon Credits and Offset Integrity", "CBAMX": "CBAM Compliance for Exporters", "S3VC": "Scope 3 Value Chain Carbon Accounting", "DMAT": "Double Materiality Assessment for Sustainability Reporting", "ESGD": "ESG Data Governance and Assurance Readiness", "NZTP": "Net Zero Transition Planning", "CEPR": "Circular Economy and Extended Producer Responsibility (EPR)", "SHWM": "Solid and Hazardous Waste Management", "WSWC": "Water Stewardship and Wastewater Compliance", "AQEC": "Air Quality and Industrial Emissions Control", "EMS14": "Environmental Management Systems: ISO 14001 in Practice", "PFAS": "Hazardous Chemicals, PFAS and Safer Substitution", "EIAP": "Environmental Impact Assessment (EIA) in Practice", "OHS45": "Occupational Health and Safety Management: ISO 45001 in Practice", "ENM50": "Energy Efficiency and Energy Management: ISO 50001 in Practice", "RENF": "Renewable Energy Project Foundations", "ADAPT": "Climate Adaptation and Resilience Planning", "GFIN": "Green Finance Foundations", "TNFD": "Biodiversity and Nature-Related Disclosure Foundations (TNFD)", "PLAST": "Plastics, Marine Litter and Ocean Protection", "SUP3": "Supplier Engagement for Scope 3 Reduction", "PCFL": "Product Carbon Footprint and Life Cycle Assessment (LCA)", "LEAP": "Biodiversity Assessment and TNFD LEAP in Practice", "NBSW": "Nature-Based Solutions for Climate and Water", "SOIL": "Soil Protection and Contaminated Land Management", "NVAC": "Noise and Vibration Assessment and Control", "SAFS": "Sustainable Agriculture and Food Systems", "GBEC": "Green Buildings and Embodied Carbon", "GTFD": "Green Transport and Fleet Decarbonisation", "REPC": "Renewable Energy Project Coordination", "GFBL": "Green Finance in Practice: Taxonomies, Bonds and Loans", "CRFI": "Climate Risk Scenario Analysis and Financial Impact", "SEAE": "Strategic Environmental Assessment and EIA Coordination", "IEHS": "Integrated EHS Management Systems (ISO 14001, ISO 45001 and ISO 50001)", "WTRC": "Water Risk and Watershed Coordination", "CHCC": "Chemical Safety and Regulatory Compliance Coordination", "CDIS": "Circular Design and Industrial Symbiosis", "EMLQ": "Environmental Monitoring, Sampling and Laboratory Quality Assurance", "VNLD": "Bảo vệ trẻ em Việt Nam khỏi chì — Đào tạo nhận diện nguồn chì và hành động an toàn", "LSSK": "Trường học và trường mầm non an toàn với chì", "ULAB": "An toàn thu gom, lưu trữ và vận chuyển ắc quy chì-axit đã qua sử dụng", "LPHR": "Sơn chì và cải tạo nhà an toàn với chì"}; // vn3-programmes-20261227 // vn-programme-20261227
  var FACULTY_ACCENTS = {"CHD": "#16283f", "EDU": "#1e4d3a", "BAT": "#3a3a3a", "WST": "#5a3d1e", "GIS": "#0f4c4c", "RES": "#3d2b56", "NPO": "#5c1f2e", "ESGF": "#14532d", "SRGI": "#14532d", "GHG12": "#7c2d12", "CCOI": "#7c2d12", "CBAMX": "#7c2d12", "S3VC": "#7c2d12", "DMAT": "#14532d", "ESGD": "#14532d", "NZTP": "#7c2d12", "CEPR": "#5a3d1e", "SHWM": "#5a3d1e", "WSWC": "#0f766e", "AQEC": "#0f766e", "EMS14": "#0f766e", "PFAS": "#0f766e", "EIAP": "#0f766e", "OHS45": "#3a3a3a", "ENM50": "#b45309", "RENF": "#b45309", "ADAPT": "#b45309", "GFIN": "#14532d", "TNFD": "#0f766e", "PLAST": "#5a3d1e", "SUP3": "#7c2d12", "PCFL": "#7c2d12", "LEAP": "#0f4c4c", "NBSW": "#0f766e", "SOIL": "#0f766e", "NVAC": "#0f766e", "SAFS": "#0f766e", "GBEC": "#b45309", "GTFD": "#b45309", "REPC": "#b45309", "GFBL": "#14532d", "CRFI": "#14532d", "SEAE": "#0f766e", "IEHS": "#14532d", "WTRC": "#0f766e", "CHCC": "#0f766e", "CDIS": "#5a3d1e", "EMLQ": "#0f4c4c", "VNLD": "#0f766e", "LSSK": "#1e4d3a", "ULAB": "#3a3a3a", "LPHR": "#b45309"}; // vn3-programmes-20261227 // vn-programme-20261227
  var VN_ONLY = {"VNLD": 1, "LSSK": 1, "ULAB": 1, "LPHR": 1}; // vn-only-qlang-20261229
  function syncQlang() {
    var q = document.getElementById("lfg-exam-qlang");
    if (!q) return;
    var vnOnly = !!VN_ONLY[faculty()];
    for (var i = 0; i < q.options.length; i++) {
      if (q.options[i].value !== "vi") q.options[i].disabled = vnOnly;
    }
    if (vnOnly) q.value = "vi";
  }
  function faculty() {
    var el = document.getElementById("lfg-exam-faculty");
    return el && FACULTY_NAMES[el.value] ? el.value : "CHD";
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fill(s, o) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : "{" + k + "}"; });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function loadBank() {
    var fac = faculty();
    if (bank && bank._fac === fac) return Promise.resolve(bank);
    return fetch("/assets/toolkit/exam-practice.json").then(function (r) {
      if (!r.ok) throw new Error("bank");
      return r.json();
    }).then(function (j) {
      bank = j.faculties[fac] || j.faculties.CHD; bank._fac = fac; return bank;
    });
  }

  function pickMock() {
    // 15 questions: 1 safety + 1 other per module (12), plus 3 more.
    // A module with no safety question in the practice bank contributes
    // two ordinary questions instead of an undefined entry.
    var out = [], used = {};
    for (var m = 1; m <= 6; m++) {
      var inMod = bank.filter(function (q) { return q.module === m; });
      var safety = shuffle(inMod.filter(function (q) { return q.safety; }));
      var rest = shuffle(inMod.filter(function (q) { return !q.safety; }));
      var take = [];
      if (safety.length) take.push(safety[0]);
      take = take.concat(rest.slice(0, 2 - take.length));
      take.forEach(function (q) { used[q.id] = true; out.push(q); });
    }
    var extra = shuffle(bank.filter(function (q) { return !used[q.id]; }));
    return shuffle(out.concat(extra.slice(0, 15 - out.length))).slice(0, 15);
  }

  function startMock() {
    syncQlang();
    var qlangEl = document.getElementById("lfg-exam-qlang");
    loadBank().then(function () {
      session = {
        mode: "mock", qs: pickMock(), idx: 0, answers: {},
        qlang: qlangEl.value, deadline: Date.now() + 15 * 60000
      };
      session.qs.forEach(function (q) { q._order = shuffle([0, 1, 2, 3]); });
      renderQ();
      clearInterval(timer);
      timer = setInterval(tick, 1000); tick();
    }).catch(function () {
      root.innerHTML = "<p role='alert'>" + esc(T.server_error) + "</p>";
    });
  }

  function startOfficial() {
    syncQlang();
    var nameEl = document.getElementById("lfg-exam-name");
    var honourEl = document.getElementById("lfg-exam-honour");
    var qlangEl = document.getElementById("lfg-exam-qlang");
    if (!nameEl.value.trim()) { nameEl.focus(); nameEl.setAttribute("aria-invalid", "true"); return; }
    if (!honourEl.checked) { honourEl.focus(); return; }
    root.innerHTML = "<p role='status'>…</p>";
    fetch("/api/exam/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nameEl.value.trim(), qlang: qlangEl.value, honour: true, faculty: faculty()
      })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (r.status === 401 && j.error === "login_required") {
          var pfx = LANG === "en" ? "" : "/" + LANG;
          var msg = {
            en: "Please sign in or register free first — your certificate is kept in your learner account.",
            vi: "Hãy đăng nhập hoặc đăng ký miễn phí trước — chứng nhận của bạn sẽ được giữ trong tài khoản học viên."
          }[LANG] || "Please sign in or register free first — your certificate is kept in your learner account.";
          root.innerHTML = "<p role='alert'>" + esc(msg) + " <a href='" + pfx +
            "/academy/dashboard/'>" + esc(msg.split("—")[0].trim()) + "</a></p>";
          throw new Error("login_required");
        }
        if (!r.ok) throw new Error("start");
        return j;
      });
    }).then(function (j) {
      session = {
        mode: "official", token: j.token, qs: j.questions, idx: 0,
        answers: {}, qlang: qlangEl.value, deadline: j.deadline
      };
      renderQ();
      clearInterval(timer);
      timer = setInterval(tick, 1000); tick();
    }).catch(function (err) {
      if (err && err.message === "login_required") return;
      root.innerHTML = "<p role='alert'>" + esc(T.server_error) + "</p>";
    });
  }

  function tick() {
    var el = document.getElementById("lfg-exam-timer");
    if (!el || !session) return;
    var left = Math.max(0, session.deadline - Date.now());
    var mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000);
    el.textContent = T.time_left + ": " + mm + ":" + ("0" + ss).slice(-2);
    if (left <= 0) { clearInterval(timer); finish(); }
  }

  function renderQ() {
    var q = session.qs[session.idx];
    var text, options;
    if (session.mode === "official") {
      text = q.q; options = q.options;
    } else {
      var body = q[session.qlang] || q.en;
      text = body.q;
      options = q._order.map(function (oi) { return body.options[oi]; });
    }
    var html = "<p class='lfg-exam-meta'><span>" +
      esc(fill(T.question_of, { n: session.idx + 1, total: session.qs.length })) +
      "</span> · <span id='lfg-exam-timer' role='timer'></span> · <span>" +
      esc(T.module_check) + " " + q.module + "</span></p>";
    html += "<fieldset class='lfg-exam-q'><legend>" + esc(text) + "</legend>";
    options.forEach(function (opt, di) {
      var value = session.mode === "official" ? di : q._order[di];
      var checked = session.answers[q.id] === value ? " checked" : "";
      html += "<label class='lfg-exam-opt'><input type='radio' name='lfg-q' value='" + value + "'" + checked + "> " +
        esc(opt) + "</label>";
    });
    html += "</fieldset><p class='lfg-exam-nav'>";
    if (session.idx > 0) html += "<button type='button' id='lfg-prev'>" + esc(T.previous) + "</button> ";
    if (session.idx < session.qs.length - 1)
      html += "<button type='button' id='lfg-next'>" + esc(T.next) + "</button> ";
    html += "<button type='button' id='lfg-submit'>" + esc(T.submit) + "</button></p>";
    root.innerHTML = html;
    root.querySelectorAll("input[name='lfg-q']").forEach(function (r) {
      r.addEventListener("change", function () { session.answers[q.id] = Number(r.value); });
    });
    var prev = document.getElementById("lfg-prev"), next = document.getElementById("lfg-next");
    if (prev) prev.addEventListener("click", function () { session.idx--; renderQ(); tick(); });
    if (next) next.addEventListener("click", function () { session.idx++; renderQ(); tick(); });
    document.getElementById("lfg-submit").addEventListener("click", finish);
    tick();
  }

  function resultHtml(passed, score, correct, total, safetyOk, safetyTotal, weakModules, isMock) {
    var html = "<div class='lfg-exam-result' role='status'><h3>" +
      esc(isMock ? T.mock_done : (passed ? T.passed : T.failed)) + "</h3><p>" +
      esc(fill(T.your_score, { score: score })) + " (" + correct + "/" + total + ") · " +
      esc(fill(T.safety_score, { n: safetyOk, total: safetyTotal })) + "</p>";
    if (!isMock && !passed) {
      html += "<p>" + esc(T.retake_advice) + "</p>";
      if (weakModules && weakModules.length) html += "<p>" + esc(T.weak_modules) + ": " +
        weakModules.map(function (m) { return esc(T.module_check) + " " + m; }).join(", ") + "</p>";
    }
    return html + "</div>";
  }

  function finish() {
    if (!session) return;
    clearInterval(timer);
    var s = session; session = null;
    if (s.mode === "official") {
      root.innerHTML = "<p role='status'>…</p>";
      fetch("/api/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: s.token, answers: s.answers })
      }).then(function (r) {
        if (!r.ok) throw new Error("submit");
        return r.json();
      }).then(function (j) {
        root.innerHTML = resultHtml(j.passed, j.score, j.correct, j.total,
          j.safetyOk, j.safetyTotal, j.weakModules, false);
        if (j.passed && j.certificate &&
            j.certificate.status === "pending_portfolio")
          showPending(j.certificate);
        else if (j.passed && j.certificate) showCertificate(j.certificate);
        root.scrollIntoView({ block: "start" });
      }).catch(function () {
        root.innerHTML = "<p role='alert'>" + esc(T.server_error) + "</p>";
      });
      return;
    }
    var correct = 0, safetyOk = 0, safetyTotal = 0, weak = {};
    s.qs.forEach(function (q) {
      var body = q[s.qlang] || q.en;
      var ok = s.answers[q.id] === body.answer;
      if (ok) correct++; else weak[q.module] = (weak[q.module] || 0) + 1;
      if (q.safety) { safetyTotal++; if (ok) safetyOk++; }
    });
    var score = Math.round(correct / s.qs.length * 100);
    var html = resultHtml(false, score, correct, s.qs.length, safetyOk, safetyTotal, null, true);
    html += "<div class='lfg-exam-review'>";
    s.qs.forEach(function (q, i) {
      var body = q[s.qlang] || q.en;
      var ok = s.answers[q.id] === body.answer;
      html += "<div class='lfg-exam-rev'><p><b>" + (i + 1) + ". " + esc(ok ? T.correct : (s.answers[q.id] == null ? (T.unanswered || T.incorrect) : T.incorrect)) +
        "</b> — " + esc(body.q) + "</p><p>" + esc(body.options[body.answer]) + "</p><p><i>" +
        esc(T.explanation) + ":</i> " + esc(body.why) + "</p></div>";
    });
    html += "</div>";
    root.innerHTML = html;
    root.scrollIntoView({ block: "start" });
  }

  function showPending(cert) {
    var el = document.getElementById("lfg-certificate");
    if (!el) return;
    var vi = LANG === "vi";
    el.innerHTML = "<div role='status'><h3>" + esc(vi
      ? "Đậu thi — giai đoạn 2: portfolio / vấn đáp"
      : "Exam passed — Stage 2: portfolio / viva") + "</h3><p>" + esc(vi
      ? "Mã chứng nhận đang chờ (pending) của bạn: "
      : "Your pending certificate number: ")
      + "<b>" + esc(cert.code) + "</b>. " + esc(vi
      ? "Đây chưa phải chứng nhận có hiệu lực. Nộp portfolio/đề án kèm mã này trên trang chương trình; chứng nhận chỉ được cấp sau khi Hội đồng duyệt và vấn đáp."
      : "This is not yet a valid certificate. Submit your portfolio/project with this number on the programme page; the certificate is issued only after Assessment Board approval and viva.")
      + "</p><p><a href='/academy/practitioner/#lfg-portfolio'>" + esc(vi
      ? "Nộp portfolio / tra trạng thái" : "Submit portfolio / check status")
      + "</a></p></div>";
  }

  function showCertificate(cert) {
    var el = document.getElementById("lfg-certificate");
    if (window.LFGRenderCertificate) {
      window.LFGRenderCertificate(el, cert, T.download_cert);
    }
  }

  var examForm = document.getElementById("lfg-exam-form");
  /* form-state-2026-12-18: faculty/qlang only; never the name */
  var examParams = new URLSearchParams(location.search);
  if (examForm) examForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var next = new URLSearchParams(location.search);
    var fac = document.getElementById("lfg-exam-faculty");
    var qlang = document.getElementById("lfg-exam-qlang");
    if (fac && fac.value) next.set("faculty", fac.value); else next.delete("faculty");
    if (qlang && qlang.value) next.set("qlang", qlang.value); else next.delete("qlang");
    var qs = next.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  });
  var facParam = examParams.get("faculty");
  var facEl = document.getElementById("lfg-exam-faculty");
  if (facEl && facParam) {
    if (FACULTY_NAMES[facParam.toUpperCase()]) {
      facEl.value = facParam.toUpperCase();
    } else if (root) {
      root.innerHTML = "<p role='alert'>" + esc(LANG === "vi"
        ? "Mã khoa trong liên kết không hợp lệ; hãy chọn khoa trước khi thi."
        : "The faculty code in this link is not valid; please choose your faculty before sitting.") + "</p>";
    }
  }
  var qlangParam = examParams.get("qlang");
  var qlangEl = document.getElementById("lfg-exam-qlang");
  if (qlangEl && (qlangParam === "en" || qlangParam === "vi")) {
    qlangEl.value = qlangParam;
  }
  var mockBtn = document.getElementById("lfg-start-mock");
  var offBtn = document.getElementById("lfg-start-official");
  if (mockBtn) mockBtn.addEventListener("click", startMock);
  if (offBtn) offBtn.addEventListener("click", startOfficial);
  var facEl = document.getElementById("lfg-exam-faculty");
  if (facEl) facEl.addEventListener("change", syncQlang);
  syncQlang();
})();
