/* Lead-Free Generation Academy programme filter (17/12/2026).
   Filters programme cards by faculty, audience, level, language,
   duration and free text. No tracking, no network calls. */
(function () {
  "use strict";
  var share = document.getElementById("lfg-academy-share");
  if (share) {
    share.addEventListener("click", function () {
      var url = location.origin + location.pathname;
      if (navigator.share) { navigator.share({ title: document.title, url: url }).catch(function () {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(url).catch(function () {}); share.textContent = url; }
    });
  }
  var list = document.getElementById("lfg-academy-cards");
  if (!list) return;
  var cards = Array.prototype.slice.call(list.querySelectorAll("[data-academy-card]"));
  var fields = {
    q: document.getElementById("lfg-academy-q"),
    faculty: document.getElementById("lfg-academy-faculty"),
    audience: document.getElementById("lfg-academy-audience"),
    level: document.getElementById("lfg-academy-level"),
    language: document.getElementById("lfg-academy-language"),
    duration: document.getElementById("lfg-academy-duration")
  };
  var count = document.getElementById("lfg-academy-count");
  var none = document.getElementById("lfg-academy-none");
  var countSuffix = count ? count.textContent.replace(/^\d+\s*/, "") : "";
  /* form-state-2026-12-18: restore/share filter state in the URL */
  var params = new URLSearchParams(location.search);
  Object.keys(fields).forEach(function (k) {
    var el = fields[k], val = params.get(k);
    if (!el || val == null) return;
    if (el.tagName === "SELECT" && !Array.prototype.some.call(el.options, function (o) { return o.value === val; })) return;
    el.value = val;
  });
  function syncUrl() {
    var next = new URLSearchParams(location.search);
    Object.keys(fields).forEach(function (k) {
      var val = fields[k] ? fields[k].value : "";
      if (val) next.set(k, val); else next.delete(k);
    });
    var qs = next.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }
  function has(el, attr, val) {
    if (!val) return true;
    return (" " + (el.getAttribute(attr) || "") + " ").indexOf(" " + val + " ") !== -1;
  }
  function apply() {
    var q = fields.q ? fields.q.value.trim().toLowerCase() : "";
    var shown = 0;
    cards.forEach(function (card) {
      var ok = has(card, "data-faculty", fields.faculty && fields.faculty.value) &&
        has(card, "data-audience", fields.audience && fields.audience.value) &&
        has(card, "data-level", fields.level && fields.level.value) &&
        has(card, "data-language", fields.language && fields.language.value) &&
        has(card, "data-duration", fields.duration && fields.duration.value) &&
        (!q || (card.getAttribute("data-search") || "").indexOf(q) !== -1 ||
         card.textContent.toLowerCase().indexOf(q) !== -1);
      card.hidden = !ok;
      if (ok) shown += 1;
    });
    if (count) count.textContent = shown + " " + countSuffix;
    if (none) none.hidden = shown !== 0;
  }
  Object.keys(fields).forEach(function (k) {
    if (fields[k]) {
      fields[k].addEventListener("input", apply);
      fields[k].addEventListener("change", apply);
    }
  });
  /* filter-enter-2026-12-17: Enter in the search box must not submit/reload */
  var filterForm = document.getElementById("lfg-academy-filter");
  if (filterForm) filterForm.addEventListener("submit", function (ev) {
    ev.preventDefault(); syncUrl(); apply();
  });
  var reset = document.getElementById("lfg-academy-reset");
  if (reset) reset.addEventListener("click", function () {
    Object.keys(fields).forEach(function (k) { if (fields[k]) fields[k].value = ""; });
    syncUrl(); apply();
  });
  apply();
})();
