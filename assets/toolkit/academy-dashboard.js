/* Academy learner dashboard (17/12/2026). Progress, saved programmes
   and certificate codes live only in this browser (localStorage);
   nothing is sent anywhere except certificate verification lookups
   the learner starts. No child data. */
(function () {
  "use strict";
  var KEY = "lfg-academy-dashboard-v1";
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch (e) { return {}; }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  var state = load();
  state.done = state.done || {};
  state.saved = state.saved || [];
  state.certs = state.certs || [];

  // Module checklists: checkboxes with data-progress="FAC:module".
  var boxes = document.querySelectorAll("[data-progress]");
  function progress() {
    var total = boxes.length, done = 0;
    boxes.forEach(function (b) { if (b.checked) done += 1; });
    var el = document.getElementById("lfg-dash-progress");
    if (el) el.textContent = done + " / " + total;
    var bar = document.getElementById("lfg-dash-bar");
    if (bar) { bar.max = total || 1; bar.value = done; }
  }
  boxes.forEach(function (b) {
    var id = b.getAttribute("data-progress");
    b.checked = !!state.done[id];
    b.addEventListener("change", function () {
      state.done[id] = b.checked; save(state); progress();
    });
  });
  progress();

  // Saved programmes.
  var savedList = document.getElementById("lfg-dash-saved");
  function renderSaved() {
    if (!savedList) return;
    savedList.innerHTML = "";
    state.saved.forEach(function (s) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = s.url; a.textContent = s.title;
      li.appendChild(a);
      savedList.appendChild(li);
    });
    var empty = document.getElementById("lfg-dash-saved-empty");
    if (empty) empty.hidden = state.saved.length !== 0;
  }
  document.querySelectorAll("[data-save-programme]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var url = btn.getAttribute("data-save-programme");
      var title = btn.getAttribute("data-save-title") || url;
      if (!state.saved.some(function (s) { return s.url === url; })) {
        state.saved.push({ url: url, title: title }); save(state); renderSaved();
      }
      btn.textContent = "✓ " + title;
    });
  });
  renderSaved();

  // My certificates: store codes locally, verify against the registry.
  var certList = document.getElementById("lfg-dash-certs");
  function renderCerts() {
    if (!certList) return;
    certList.innerHTML = "";
    state.certs.forEach(function (code) {
      var li = document.createElement("li");
      var span = document.createElement("span");
      span.textContent = code + " ";
      var a = document.createElement("a");
      a.href = "/academy/badge/?code=" + encodeURIComponent(code);
      a.textContent = (document.getElementById("lfg-dash-cert-form") || {getAttribute:function(){return null;}}).getAttribute("data-t-badge") || "Badge";
      li.appendChild(span); li.appendChild(a);
      certList.appendChild(li);
    });
  }
  renderCerts();
  var form = document.getElementById("lfg-dash-cert-form");
  if (form) form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var input = form.querySelector("[name=code]");
    var code = (input.value || "").trim().toUpperCase();
    var out = document.getElementById("lfg-dash-cert-result");
    fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lookup: true, code: code }) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j.valid) {
          if (state.certs.indexOf(code) === -1) {
            state.certs.push(code); save(state); renderCerts();
          }
          if (out) out.textContent = code + " — VALID · " + (j.programme || "") +
            " · " + (j.date || "") + (j.expiry ? " · " + (form.getAttribute("data-t-expiry") || "expiry") + " " + j.expiry : "");
        } else if (out) {
          out.textContent = code + " — " + (j.status || "not valid").toUpperCase() +
            ". " + (form.getAttribute("data-t-not-added") || "Not added.");
        }
      })
      .catch(function () { if (out) out.textContent = form.getAttribute("data-t-network") || "Network error. Please try again."; });
  });
  var clear = document.getElementById("lfg-dash-clear");
  if (clear) clear.addEventListener("click", function () {
    state = { done: {}, saved: [], certs: [] }; save(state);
    boxes.forEach(function (b) { b.checked = false; });
    progress(); renderSaved(); renderCerts();
  });
})();
