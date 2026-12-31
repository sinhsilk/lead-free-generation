/* academy-simple 17/12/2026: collapse secondary sections, simplify
   filters/dashboard, fix home/catalog journey CTA. Progressive:
   without JS all content stays visible. No network calls. */
(function () {
  "use strict";
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  /* academy-account-2026-12-17: learner account link in Academy subnav. */
  (function () {
    if (document.querySelector('script[src*="academy-account.js"]')) return;
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/assets/toolkit/academy-account.css?v=20261217acct1";
    document.head.appendChild(css);
    var sc = document.createElement("script");
    sc.src = "/assets/toolkit/academy-account.js?v=20261217acct1";
    sc.defer = true;
    document.head.appendChild(sc);
  })();
  ready(function () {
    /* Secondary H2 sections -> closed <details>, heading kept. */
    document.querySelectorAll("h2.lfg-secondary").forEach(function (h) {
      if (h.closest("details.lfg-collapse")) return;
      var d = document.createElement("details");
      d.className = "lfg-collapse";
      var s = document.createElement("summary");
      h.parentNode.insertBefore(d, h);
      s.appendChild(h);
      d.appendChild(s);
      var n = d.nextSibling;
      while (n) {
        var next = n.nextSibling;
        if (n.nodeType === 1 && (n.tagName === "H2" ||
            n.classList.contains("end-cta") || n.classList.contains("related") ||
            n.tagName === "FOOTER")) break;
        d.appendChild(n);
        n = next;
      }
    });
    /* Extra filters -> one "more filters" disclosure. */
    var form = document.getElementById("lfg-academy-filter");
    if (form) {
      var extras = form.querySelectorAll("label.lfg-filter-extra");
      if (extras.length) {
        var fd = document.createElement("details");
        fd.className = "lfg-filter-more";
        var fs = document.createElement("summary");
        fs.textContent = form.getAttribute("data-more-filters") || "More filters";
        fd.appendChild(fs);
        form.appendChild(fd);
        extras.forEach(function (l) {
          var wrap = l.closest("p");
          fd.appendChild(l);
          /* Each field is its own grid cell now; drop the emptied
             wrapper so it cannot leave a blank column. */
          if (wrap && !wrap.textContent.trim()) wrap.remove();
        });
      }
    }
    /* Dashboard: each faculty checklist -> disclosure. */
    var next = document.querySelector(".lfg-next");
    if (next) {
      document.querySelectorAll("h3").forEach(function (h) {
        var ul = h.nextElementSibling;
        if (!ul || ul.tagName !== "UL" || !ul.querySelector("[data-progress]")) return;
        var d = document.createElement("details");
        d.className = "lfg-dash-faculty";
        var s = document.createElement("summary");
        h.parentNode.insertBefore(d, h);
        s.appendChild(h);
        d.appendChild(s);
        d.appendChild(ul);
        var p = d.nextElementSibling;
        if (p && p.tagName === "P" && p.querySelector('a[href*="/learn/exam/"]')) d.appendChild(p);
      });
      /* Next step from local progress only. */
      var cta = next.querySelector(".lfg-next-cta");
      var msg = next.querySelector(".lfg-next-msg");
      var state = {};
      try { state = JSON.parse(localStorage.getItem("lfg-academy-dashboard-v1") || "{}"); } catch (e) {}
      var done = state.done || {};
      var started = Object.keys(done).filter(function (k) { return done[k]; });
      var journeyPath = null, journeyStage = 0;
      try {
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (!k || k.indexOf("lfg-journey:") !== 0) continue;
          var v = JSON.parse(localStorage.getItem(k) || "{}");
          if ((v.done && v.done.length) || v.practice || v.official) {
            journeyPath = k.slice("lfg-journey:".length);
            journeyStage = v.official ? 3 : (v.practice ? 2 : 1);
            break;
          }
        }
      } catch (e) {}
      if (cta && journeyPath) {
        cta.href = journeyPath;
        cta.textContent = cta.getAttribute(journeyStage >= 2 ? "data-exam" : "data-continue") || cta.textContent;
        if (msg) msg.textContent = msg.getAttribute("data-started") || msg.textContent;
      } else if (cta && started.length) {
        var fac = started[0].split(":")[0].toLowerCase();
        cta.href = next.getAttribute("data-prefix") + "/academy/" + fac + "/";
        cta.textContent = cta.getAttribute("data-continue") || cta.textContent;
        if (msg) msg.textContent = msg.getAttribute("data-started") || msg.textContent;
      }
    }
    /* Subnav pill row (mobile): fade the edge that still has pills
       beyond it (CSS mask keyed on these classes; site-base hides
       the scrollbar), and bring the selected pill into view so it
       is not the one cut off. Scrolls the row only, never the page. */
    document.querySelectorAll(".academy-subnav").forEach(function (nav) {
      function cue() {
        var max = nav.scrollWidth - nav.clientWidth;
        var pos = Math.abs(nav.scrollLeft);
        nav.classList.toggle("lfg-scroll-start", max > 4 && pos > 4);
        nav.classList.toggle("lfg-scroll-end", max > 4 && pos < max - 4);
      }
      var current = nav.querySelector('a[aria-current="page"], a.is-current');
      if (current && nav.scrollWidth > nav.clientWidth) {
        var delta = current.getBoundingClientRect().left -
          nav.getBoundingClientRect().left -
          (nav.clientWidth - current.offsetWidth) / 2;
        nav.scrollLeft += delta;
      }
      cue();
      nav.addEventListener("scroll", cue, { passive: true });
      window.addEventListener("resize", cue);
      window.addEventListener("load", cue);
    });
    /* Subnav "More": close on outside click / Escape, restore focus. */
    document.querySelectorAll(".academy-subnav .lfg-more").forEach(function (d) {
      var sum = d.querySelector("summary");
      document.addEventListener("click", function (ev) {
        if (d.open && !d.contains(ev.target)) d.open = false;
      });
      d.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape" && d.open) { d.open = false; if (sum) sum.focus(); }
      });
    });
  });
  /* After journey JS: home/catalog have no lessons; point CTA at catalog. */
  window.addEventListener("load", function () {
    var hero = document.querySelector(".lfg-hero");
    var box = document.querySelector(".lfg-journey");
    if (!box) return;
    var path = location.pathname;
    if (hero || /\/academy\/catalog\/$/.test(path)) {
      var cta = box.querySelector(".lfg-journey-cta");
      var prog = box.querySelector(".lfg-journey-progress");
      if (cta) {
        cta.href = hero ? hero.getAttribute("data-catalog") : "#lfg-academy-cards";
        cta.textContent = box.getAttribute("data-browse") || cta.textContent;
      }
      if (prog) prog.textContent = "";
    }
  });
  /* academy-layout2: bottom nav current state + exam card focus. */
  ready(function () {
    var path = location.pathname;
    document.querySelectorAll(".lfg-bottomnav a").forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var target = href.split("#")[0];
      /* exam-ux-2026-12-31: visual only; the page keeps a single
         aria-current (subnav chip / breadcrumb) from build.py. */
      if (target && path === target) a.classList.add("is-current");
    });
    document.querySelectorAll(".lfg-exam-card a").forEach(function (a) {
      a.addEventListener("click", function () {
        var name = document.getElementById("lfg-exam-name");
        if (name) setTimeout(function () { name.focus({ preventScroll: true }); }, 350);
      });
    });
  });
})();
