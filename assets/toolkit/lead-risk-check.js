/* lead-risk-check 20/12/2026: home lead-risk self-check.
   Storage follows the Academy journey mechanism exactly: state lives in
   localStorage under "lfg-journey:<path>" as {done, practice, official}
   plus extra local-only fields (academy-account.js preserves extra
   fields locally and syncs only done/practice/official to the server
   via POST /api/account progress_save when signed in). Answers and the
   result band are extra local fields: they never leave this device.
   done = indices of answered questions, so signed-in progress syncs
   with the learner account like course progress does. */
(function () {
  "use strict";
  var form = document.getElementById("lfg-risk-form");
  if (!form) return;
  var key = "lfg-journey:" + location.pathname;
  var fields = Array.prototype.slice.call(
    form.querySelectorAll("fieldset.lfg-risk-q"));
  var resultBox = document.getElementById("lfg-risk-result");
  var bandEl = document.getElementById("lfg-risk-band");
  var summaryEl = document.getElementById("lfg-risk-summary");
  var stepsEl = document.getElementById("lfg-risk-steps");
  var savedEl = document.getElementById("lfg-risk-saved");
  var signedIn = false;

  function readState() {
    try {
      var s = JSON.parse(localStorage.getItem(key) || "{}");
      return (s && typeof s === "object") ? s : {};
    } catch (e) { return {}; }
  }
  function writeState(state) {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch (e) {}
  }
  function api(payload) {
    return fetch("/api/account", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-LFG-Account": "1" },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); });
  }
  var syncTimer = null;
  function syncSoon(state) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      var prog = {};
      prog[location.pathname] = {
        done: state.done || [],
        practice: !!state.practice,
        official: !!state.official
      };
      api({ action: "progress_save", progress: prog }).catch(function () {});
    }, 800);
  }

  function answers() {
    return fields.map(function (fs) {
      var checked = fs.querySelector("input[type=radio]:checked");
      return checked ? checked.value : null;
    });
  }
  function score(ans) {
    var total = 0, yes = 0, unknown = 0, answered = 0;
    ans.forEach(function (a) {
      if (a === "yes") { total += 2; yes++; answered++; }
      else if (a === "unknown") { total += 1; unknown++; answered++; }
      else if (a === "no") { answered++; }
    });
    return { total: total, yes: yes, unknown: unknown, answered: answered };
  }
  function bandFor(total) {
    if (total >= 7) return "higher";
    if (total >= 3) return "medium";
    return "lower";
  }
  var BAND_TEXT = {
    lower: {
      title: "Lower chance of lead exposure",
      summary: "Fewer of these nine risks showed up in your answers. That is good news, but it is not a guarantee: this check cannot rule out lead you do not know about, and there is no known safe level of lead in a child's blood. Keep up wet cleaning and hand washing, and ask a doctor about a blood lead test if you are ever worried, especially at 12 and 24 months."
    },
    medium: {
      title: "Medium chance of lead exposure",
      summary: "Several possible lead sources showed up in your answers. Work through the steps below, starting today, and ask your child's doctor or clinic about a blood lead test — especially if your child is 12 or 24 months old. This result is not a diagnosis; only a blood test can show a child's blood lead level."
    },
    higher: {
      title: "Higher chance of lead exposure",
      summary: "Many possible lead sources showed up in your answers. Start the steps below today, and ask your child's doctor or clinic promptly about a blood lead test. This result is not a diagnosis and it does not mean your child has been harmed; only a blood test can show a child's blood lead level, and any treatment is the doctor's decision."
    }
  };

  function render(ans, savedNote) {
    var s = score(ans);
    if (!s.answered) { resultBox.hidden = true; return; }
    var band = bandFor(s.total);
    bandEl.textContent = BAND_TEXT[band].title;
    summaryEl.textContent = BAND_TEXT[band].summary +
      " You answered yes to " + s.yes + " and don't know to " +
      s.unknown + " of " + fields.length + " questions" +
      (s.answered < fields.length
        ? " (" + (fields.length - s.answered) + " not answered yet)."
        : ".");
    stepsEl.innerHTML = "";
    var flagged = fields.filter(function (fs, i) {
      return ans[i] === "yes" || ans[i] === "unknown";
    });
    if (flagged.length) {
      var h = document.createElement("h3");
      h.textContent = "Your first steps";
      stepsEl.appendChild(h);
      var ul = document.createElement("ul");
      flagged.forEach(function (fs) {
        var action = fs.querySelector(".lfg-risk-action");
        if (!action) return;
        var li = document.createElement("li");
        li.textContent = action.textContent.replace(/^Do first:\s*/, "");
        ul.appendChild(li);
      });
      stepsEl.appendChild(ul);
    }
    savedEl.textContent = savedNote || (signedIn
      ? "Saved on this device. Your check progress syncs with your learner account; your answers stay on this device."
      : "Saved on this device only. Create a free learner account and sign in if you want your check progress to sync with your account; your answers stay on this device either way.");
    resultBox.hidden = false;
  }

  function saveAndRender() {
    var ans = answers();
    var s = score(ans);
    var state = readState();
    state.done = [];
    ans.forEach(function (a, i) { if (a) state.done.push(i); });
    state.practice = !!state.practice;
    state.official = !!state.official;
    state.leadRiskCheck = {
      answers: ans,
      band: s.answered ? bandFor(s.total) : null,
      score: s.total,
      date: new Date().toISOString().slice(0, 10)
    };
    writeState(state);
    syncSoon(state);
    render(ans);
  }

  /* restore a previous result on this device */
  var prior = readState();
  if (prior.leadRiskCheck && Array.isArray(prior.leadRiskCheck.answers)) {
    prior.leadRiskCheck.answers.forEach(function (a, i) {
      if (!a || !fields[i]) return;
      var input = fields[i].querySelector(
        "input[type=radio][value=" + a + "]");
      if (input) input.checked = true;
    });
    render(answers(),
      "This is the result saved on this device" +
      (prior.leadRiskCheck.date ? " on " + prior.leadRiskCheck.date : "") +
      ". Change any answer and press \"See my result\" to update it.");
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    saveAndRender();
    resultBox.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  form.addEventListener("change", function () {
    /* keep the saved state current even without pressing the button */
    if (!resultBox.hidden) saveAndRender();
  });
  var clearBtn = document.getElementById("lfg-risk-clear");
  if (clearBtn) clearBtn.addEventListener("click", function () {
    fields.forEach(function (fs) {
      Array.prototype.forEach.call(
        fs.querySelectorAll("input[type=radio]"),
        function (input) { input.checked = false; });
    });
    var state = readState();
    state.done = [];
    delete state.leadRiskCheck;
    writeState(state);
    syncSoon(state);
    resultBox.hidden = true;
  });

  /* signed-in? then progress syncs with the account (journey pattern);
     merge server done indices the same way academy-journey.js does. */
  api({ action: "me" }).then(function (j) {
    if (!j || !j.logged_in) return;
    signedIn = true;
    var remote = j.progress && j.progress[location.pathname];
    if (remote && Array.isArray(remote.done)) {
      var state = readState();
      var done = Array.isArray(state.done) ? state.done.slice() : [];
      remote.done.forEach(function (i) {
        if (done.indexOf(i) < 0) done.push(i);
      });
      state.done = done;
      writeState(state);
    }
    if (!resultBox.hidden) render(answers());
  }).catch(function () {});
})();
