/* Academy phase-2 forms (17/12/2026): practitioner application,
   cohort registration, events/community, organisation referral,
   and status lookup by code. Posts to /api/academy/* on this site. */
(function () {
  "use strict";
  function show(el, text, ok) {
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.setAttribute("role", ok ? "status" : "alert");
  }
  document.querySelectorAll("form[data-academy-form]").forEach(function (form) {
    var kind = form.getAttribute("data-academy-form");
    var out = form.querySelector("[data-form-result]");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      data.attest = !!form.querySelector("[name=attest]:checked");
      var btn = form.querySelector("button[type=submit]");
      if (btn) btn.disabled = true;
      fetch("/api/academy/" + kind, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().then(function (j) { return [r.status, j]; }); })
        .then(function (pair) {
          var j = pair[1];
          if (pair[0] === 200 && j.ok) {
            show(out, (j.code ? j.code + " — " : "") + (j.cert_title ? j.cert_title + ". " : "") + (j.note || "OK"), true);
            form.reset();
          } else {
            show(out, "Error: " + (j.error || pair[0]) +
              ". Please check the form, or email contact@leadfreegeneration.org.", false);
          }
        }).catch(function () {
          show(out, "Network error. Please try again, or email contact@leadfreegeneration.org.", false);
        }).then(function () { if (btn) btn.disabled = false; });
    });
  });
  document.querySelectorAll("form[data-academy-status]").forEach(function (form) {
    var kind = form.getAttribute("data-academy-status");
    var out = form.querySelector("[data-form-result]");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var code = (form.querySelector("[name=code]").value || "").trim();
      fetch("/api/academy/" + kind, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lookup: true, code: code }) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j.found) {
            show(out, j.code + " — " + j.status +
              (j.cert_title ? " · " + j.cert_title : "") +
              (j.faculty ? " · " + j.faculty : "") +
              (j.level ? " · " + j.level : "") +
              (j.language ? " · " + j.language : "") +
              (j.date ? " · " + j.date : "") +
              (j.note ? " " + j.note : ""), true);
          } else {
            show(out, "Code not found. Check the code exactly as issued.", false);
          }
        }).catch(function () { show(out, "Network error. Please try again.", false); });
    });
  });
})();
