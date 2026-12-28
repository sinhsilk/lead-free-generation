/* Programme Affiliates (17/12/2026): registration, status lookup by
   AFF code, public register (approved + consented only), badge data.
   Posts to /api/network/affiliate on this site. No-JS forms still work:
   the API redirects back with ?affiliate=pending&code= or failed. */
(function () {
  "use strict";
  function show(el, text, ok) {
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.setAttribute("role", ok ? "status" : "alert");
  }
  var form = document.querySelector("form[data-network-form='affiliate']");
  var statusForm = document.querySelector("form[data-network-status='affiliate']");
  // No-JS round trip result.
  var params = new URLSearchParams(location.search);
  if (form && params.get("affiliate")) {
    var out0 = form.querySelector("[data-form-result]");
    if (params.get("affiliate") === "pending" && params.get("code")) {
      show(out0, params.get("code") +
        " — application received, status: pending review. " +
        "Keep this code to check the status. Approval, funding and " +
        "endorsement are not promised.", true);
    } else if (params.get("affiliate") === "failed") {
      show(out0, "Submission failed (" + (params.get("reason") || "error") +
        "). Please check the form, or email contact@leadfreegeneration.org.", false);
    }
  }
  if (form) {
    var out = form.querySelector("[data-form-result]");
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      data.attest = !!form.querySelector("[name=attest]:checked");
      data.public_consent = !!form.querySelector("[name=public_consent]:checked");
      var btn = form.querySelector("button[type=submit]");
      if (btn) btn.disabled = true;
      fetch("/api/network/affiliate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json().then(function (j) { return [r.status, j]; }); })
        .then(function (pair) {
          var j = pair[1];
          if (pair[0] === 200 && j.ok) {
            show(out, (j.code ? j.code + " — " : "") + (j.note || "OK"), true);
            form.reset();
          } else {
            show(out, "Error: " + (j.error || pair[0]) +
              ". Please check the form, or email contact@leadfreegeneration.org.", false);
          }
        }).catch(function () {
          show(out, "Network error. Please try again, or email contact@leadfreegeneration.org.", false);
        }).then(function () { if (btn) btn.disabled = false; });
    });
  }
  function lookup(code, out) {
    fetch("/api/network/affiliate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lookup: true, code: code }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.found) {
          show(out, j.code + " — " + j.org + " · " + j.tier + " · " +
            j.country + " · status: " + j.status +
            (j.date ? " · " + j.date : "") +
            (j.expiry ? " · expiry " + j.expiry : ""), j.status === "approved");
        } else {
          show(out, "Code not found. Check the code exactly as issued.", false);
        }
      }).catch(function () { show(out, "Network error. Please try again.", false); });
  }
  if (statusForm) {
    var sout = statusForm.querySelector("[data-form-result]");
    statusForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      lookup((statusForm.querySelector("[name=code]").value || "").trim(), sout);
    });
    // Badge verify links land here with ?code=AFF-...
    if (params.get("code")) {
      statusForm.querySelector("[name=code]").value = params.get("code");
      lookup(params.get("code"), sout);
    }
  }
  // Public register: approved + consented only; empty stays honest.
  var list = document.querySelector("[data-affiliate-list]");
  if (list) {
    fetch("/api/network/affiliate?list=public")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.affiliates || !j.affiliates.length) return;
        var ul = document.createElement("ul");
        j.affiliates.forEach(function (a) {
          var li = document.createElement("li");
          li.textContent = a.org + " — " + a.tier + " · " + a.country +
            (a.field ? " · " + a.field : "") + " · " + a.code + " · " + a.year;
          ul.appendChild(li);
        });
        list.textContent = "";
        list.appendChild(ul);
      }).catch(function () { /* keep the honest static 0 text */ });
  }
})();
