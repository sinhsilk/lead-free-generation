/* Academy digital badge (17/12/2026): renders a shareable badge only
   when /api/academy/badge confirms a valid registry certificate. */
(function () {
  "use strict";
  var root = document.getElementById("lfg-badge");
  if (!root) return;
  var out = document.getElementById("lfg-badge-result");
  function t(name, en) { return root.getAttribute("data-t-" + name) || en; }
  var form = document.getElementById("lfg-badge-form");
  function render(code) {
    if (!code) return;
    fetch("/api/academy/badge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lookup: true, code: code }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        out.innerHTML = "";
        var p = document.createElement("p");
        if (!j.badge) {
          p.textContent = code + " — " + String(j.status || "not_found")
            .replace("_", " ").toUpperCase() +
            ". " + t("no-badge", "No badge is issued for this code.");
          out.appendChild(p);
          return;
        }
        var box = document.createElement("div");
        box.className = "academy-badge";
        var h = document.createElement("h2");
        h.textContent = j.cert_title || (j.level + " " + t("cert", "Certificate") + " — " + (j.faculty || ""));
        var who = document.createElement("p");
        who.textContent = j.name;
        var prog = document.createElement("p");
        prog.textContent = ((j.faculty || j.pathway || j.track || "") + " — " + (j.programme || "")).replace(/^ — /, "");
        var meta = document.createElement("p");
        meta.textContent = j.code + " · " + j.date +
          (j.expiry ? " · " + t("valid-until", "valid until") + " " + j.expiry : "") +
          " · Lead-Free Generation Academy";
        var links = document.createElement("p");
        var v = document.createElement("a");
        v.href = j.verify_url; v.textContent = t("verify", "Verify in the registry");
        var li = document.createElement("a");
        li.href = j.linkedin_share; li.target = "_blank"; li.rel = "noopener";
        li.textContent = t("share", "Share on LinkedIn");
        links.appendChild(v);
        links.appendChild(document.createTextNode(" · "));
        links.appendChild(li);
        var copy = document.createElement("button");
        copy.type = "button";
        copy.textContent = t("copy", "Copy share text");
        copy.addEventListener("click", function () {
          if (navigator.clipboard) {
            navigator.clipboard.writeText(j.share_text).then(function () {
              copy.textContent = t("copied", "Copied");
            }, function () {});
          }
        });
        box.appendChild(h); box.appendChild(who); box.appendChild(prog);
        box.appendChild(meta); box.appendChild(links); box.appendChild(copy);
        out.appendChild(box);
      })
      .catch(function () { out.textContent = t("network", "Network error. Please try again."); });
  }
  var params = new URLSearchParams(location.search);
  if (params.get("code")) {
    var input = form && form.querySelector("[name=code]");
    if (input) input.value = params.get("code");
    render(params.get("code").trim().toUpperCase());
  }
  if (form) form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    render((form.querySelector("[name=code]").value || "").trim().toUpperCase());
  });
})();
