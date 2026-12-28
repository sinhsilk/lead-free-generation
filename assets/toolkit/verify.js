/* Lead-Free Generation certificate verification (17/12/2026).
   Looks the Certificate No. up in the organisation registry on the server
   (/api/verify) and shows status (valid / expired / suspended / revoked)
   with issue and expiry dates. A number the server never issued is
   rejected, however well-formed. */
(function () {
  "use strict";
  var cfgEl = document.getElementById("lfg-verify-config");
  if (!cfgEl) return;
  var T = JSON.parse(cfgEl.textContent).t;
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function record(j, heading) {
    var status = j.revoked ? "REVOKED" : j.expired ? "EXPIRED" :
      (j.status === "suspended" ? "SUSPENDED" : j.valid ? "VALID" : String(j.status || "").toUpperCase());
    var pcode = j.faculty || j.pathway || j.track || "";
    return "<div role='status'><p><b>" + esc(heading) + "</b></p>" +
      (j.cert_title ? "<p><b>" + esc(j.cert_title) + "</b></p>" : "") + "<ul>" +
      "<li>Status: <b>" + esc(status) + "</b></li>" +
      "<li>" + esc(T.cert_code) + ": <b>" + esc(j.code) + "</b></li>" +
      "<li>" + esc(T.recipient) + ": <b>" + esc(j.name) + "</b></li>" +
      (j.programme ? "<li>" + esc(pcode) + " — " + esc(j.programme) + "</li>" : "") +
      (j.level ? "<li>" + esc(T.level) + ": " + esc(j.level) + "</li>" : "") +
      "<li>" + esc(T.issue_date) + ": " + esc(j.date) + "</li>" +
      "<li>Valid until: " + esc(j.expiry || "no expiry — completion record") + "</li>" +
      (j.revoked && j.revoked_date ? "<li>Revoked: " + esc(j.revoked_date) + "</li>" : "") +
      "</ul></div>";
  }
  function run() {
    var input = document.getElementById("lfg-verify-code");
    var out = document.getElementById("lfg-verify-result");
    var code = String(input.value || "").replace(/\s+/g, "").toUpperCase();
    if (!code) return;
    out.innerHTML = "<p role='status'>…</p>";
    fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lookup: true, code: code }) })
      .then(function (r) {
        if (!r.ok) throw new Error("verify");
        return r.json();
      })
      .then(function (j) {
        if (j.revoked) { out.innerHTML = record(j, T.revoked); return; }
        if (j.expired) {
          out.innerHTML = record(j, "This certificate has expired. Registry record:");
          return;
        }
        if (j.status === "suspended") {
          out.innerHTML = record(j, "This certificate is suspended — under review. Registry record:");
          return;
        }
        if (!j.valid) {
          out.innerHTML = "<p role='alert'><b>" + esc(T.verify_invalid) + "</b></p>";
          return;
        }
        out.innerHTML = record(j, T.verify_valid);
      })
      .catch(function () {
        out.innerHTML = "<p role='alert'><b>" + esc(T.server_error) + "</b></p>";
      });
  }
  var btn = document.getElementById("lfg-verify-btn");
  if (btn) btn.addEventListener("click", run);
  var form = document.getElementById("lfg-verify-form");
  if (form) form.addEventListener("submit", function (ev) { ev.preventDefault(); run(); });
  var params = new URLSearchParams(location.search);
  var pre = params.get("code");
  if (pre) {
    document.getElementById("lfg-verify-code").value = pre;
    run();
  }
})();
