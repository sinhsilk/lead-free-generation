/* Academy phase-2 forms (17/12/2026): practitioner application,
   cohort registration, events/community, organisation referral,
   and status lookup by code. Posts to /api/academy/* on this site.
   exam-ux-2026-12-31: every error message (server, network, code
   not found, and native required/email validation) is shown in
   the page language, 12 languages; the raw server error code is
   kept in brackets for support, never as an English sentence. */
(function () {
  "use strict";
  var STR = {
    en: { check: "Please check the form and try again, or email contact@leadfreegeneration.org.", network: "Network error. Please try again, or email contact@leadfreegeneration.org.", not_found: "Code not found. Check the code exactly as issued.", required: "Please fill in this field.", email: "Please enter a valid email address." },
    vi: { check: "Hãy kiểm tra biểu mẫu và thử lại, hoặc gửi email tới contact@leadfreegeneration.org.", network: "Lỗi mạng. Hãy thử lại, hoặc gửi email tới contact@leadfreegeneration.org.", not_found: "Không tìm thấy mã. Hãy kiểm tra mã đúng như đã cấp.", required: "Hãy điền vào trường này.", email: "Hãy nhập địa chỉ email hợp lệ." },
    zh: { check: "请检查表单后重试，或发送邮件至 contact@leadfreegeneration.org。", network: "网络错误。请重试，或发送邮件至 contact@leadfreegeneration.org。", not_found: "未找到该编号。请按签发时的原文核对。", required: "请填写此项。", email: "请输入有效的电子邮箱地址。" },
    hi: { check: "फ़ॉर्म जाँचकर फिर कोशिश करें, या contact@leadfreegeneration.org पर ईमेल करें।", network: "नेटवर्क त्रुटि। फिर कोशिश करें, या contact@leadfreegeneration.org पर ईमेल करें।", not_found: "कोड नहीं मिला। कोड ठीक वैसा ही जाँचें जैसा जारी हुआ था।", required: "कृपया यह फ़ील्ड भरें।", email: "कृपया सही ईमेल पता लिखें।" },
    es: { check: "Revise el formulario e inténtelo de nuevo, o escriba a contact@leadfreegeneration.org.", network: "Error de red. Inténtelo de nuevo, o escriba a contact@leadfreegeneration.org.", not_found: "Código no encontrado. Compruebe el código tal como fue emitido.", required: "Complete este campo.", email: "Escriba una dirección de correo válida." },
    fr: { check: "Vérifiez le formulaire et réessayez, ou écrivez à contact@leadfreegeneration.org.", network: "Erreur réseau. Réessayez, ou écrivez à contact@leadfreegeneration.org.", not_found: "Code introuvable. Vérifiez le code exactement comme émis.", required: "Veuillez remplir ce champ.", email: "Veuillez saisir une adresse e-mail valide." },
    ar: { check: "تحقق من النموذج وحاول مجددًا، أو راسل contact@leadfreegeneration.org.", network: "خطأ في الشبكة. حاول مجددًا، أو راسل contact@leadfreegeneration.org.", not_found: "الرمز غير موجود. تحقق من الرمز كما صدر تمامًا.", required: "يرجى ملء هذا الحقل.", email: "يرجى إدخال بريد إلكتروني صالح." },
    bn: { check: "ফর্ম যাচাই করে আবার চেষ্টা করুন, অথবা contact@leadfreegeneration.org-এ ইমেল করুন।", network: "নেটওয়ার্ক ত্রুটি। আবার চেষ্টা করুন, অথবা contact@leadfreegeneration.org-এ ইমেল করুন।", not_found: "কোড পাওয়া যায়নি। কোডটি যেভাবে দেওয়া হয়েছিল ঠিক সেভাবে যাচাই করুন।", required: "অনুগ্রহ করে এই ঘরটি পূরণ করুন।", email: "অনুগ্রহ করে সঠিক ইমেল ঠিকানা লিখুন।" },
    pt: { check: "Verifique o formulário e tente novamente, ou escreva para contact@leadfreegeneration.org.", network: "Erro de rede. Tente novamente, ou escreva para contact@leadfreegeneration.org.", not_found: "Código não encontrado. Verifique o código exatamente como emitido.", required: "Preencha este campo.", email: "Escreva um endereço de e-mail válido." },
    ru: { check: "Проверьте форму и попробуйте снова или напишите на contact@leadfreegeneration.org.", network: "Ошибка сети. Попробуйте снова или напишите на contact@leadfreegeneration.org.", not_found: "Код не найден. Проверьте код точно как выдан.", required: "Заполните это поле.", email: "Введите действующий адрес электронной почты." },
    ur: { check: "فارم جانچ کر دوبارہ کوشش کریں، یا contact@leadfreegeneration.org پر ای میل کریں۔", network: "نیٹ ورک خرابی۔ دوبارہ کوشش کریں، یا contact@leadfreegeneration.org پر ای میل کریں۔", not_found: "کوڈ نہیں ملا۔ کوڈ بالکل ویسا ہی جانچیں جیسا جاری ہوا تھا۔", required: "براہ کرم یہ خانہ بھریں۔", email: "براہ کرم درست ای میل پتہ لکھیں۔" },
    id: { check: "Periksa formulir dan coba lagi, atau email ke contact@leadfreegeneration.org.", network: "Kesalahan jaringan. Coba lagi, atau email ke contact@leadfreegeneration.org.", not_found: "Kode tidak ditemukan. Periksa kode persis seperti diterbitkan.", required: "Isi bidang ini.", email: "Masukkan alamat email yang valid." }
  };
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var T = STR[lang] || STR.en;
  /* mobile-anchor-2026-12-31 (group C): programme pages load this
     file (portfolio form) but not exam.css, and the end-of-module
     check panel (.lfg-modcheck, built by academy-journey.js) only
     focused its first radio -- on phones the panel title/question
     parked under the sticky header, the submit row hid behind the
     fixed bottom nav, the lesson tick was a 20px target, and closing
     the panel dropped focus to <body> (nav position lost). Inject
     the >=44px touch styles here and anchor the panel into the
     clear band between header and bottom nav whenever its questions
     or action buttons (re)appear; restore focus on close. The nav
     bars themselves are never hidden or moved. */
  function navInsets() {
    var top = 12, bottom = 12;
    try {
      var vh = window.innerHeight || 0;
      document.querySelectorAll("header.nav,.lfg-bottomnav")
        .forEach(function (bar) {
          if (!bar.getBoundingClientRect) return;
          var r = bar.getBoundingClientRect();
          if (!r.height) return;
          if (r.top <= 1 && r.bottom > top) top = r.bottom + 8;
          if (vh && r.bottom >= vh - 1 && vh - r.top + 8 > bottom)
            bottom = vh - r.top + 8;
        });
      if (vh) {
        top = Math.min(top, Math.round(vh * 0.4));
        bottom = Math.min(bottom, Math.round(vh * 0.4));
      }
    } catch (e) { /* defaults stand */ }
    return { top: top, bottom: bottom };
  }
  function focusOnly(el) {
    if (!el || typeof el.focus !== "function") return;
    try { el.focus({ preventScroll: true }); }
    catch (e) { el.focus(); }
  }
  function anchorTo(el, focusEl) {
    var target = el || focusEl;
    if (!target) return;
    try {
      var ins = navInsets();
      if (target.style) {
        target.style.scrollMarginTop = ins.top + "px";
        target.style.scrollMarginBottom = ins.bottom + "px";
      }
      if (typeof target.scrollIntoView === "function") {
        var reduced = !!(window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        target.scrollIntoView({ block: "start",
          behavior: reduced ? "auto" : "smooth" });
      }
    } catch (e) { /* focus below still lands */ }
    focusOnly(focusEl);
  }
  (function injectTouchStyles() {
    try {
      if (!document.head || document.getElementById("lfg-mobile-touch-style"))
        return;
      var st = document.createElement("style");
      st.id = "lfg-mobile-touch-style";
      st.textContent =
        "form[data-academy-form] button,form[data-academy-status] button," +
        ".lfg-modcheck .lfg-modcheck-submit,.lfg-modcheck .lfg-modcheck-cancel{" +
        "box-sizing:border-box;min-width:44px;min-height:44px;padding:.65rem 1.2rem;" +
        "border-radius:999px;border:1.5px solid #0b4634;background:#0b4634;color:#fff;" +
        "font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation}" +
        ".lfg-modcheck .lfg-modcheck-cancel{background:#fff;color:#0b4634}" +
        "form[data-academy-form] button:disabled,form[data-academy-status] button:disabled," +
        ".lfg-modcheck button:disabled{opacity:.55;cursor:not-allowed}" +
        "form[data-academy-form] button:focus-visible,form[data-academy-status] button:focus-visible," +
        ".lfg-modcheck button:focus-visible,.lfg-modcheck-opt input:focus-visible," +
        ".lfg-lesson-check input:focus-visible,form[data-academy-form] input:focus-visible," +
        "form[data-academy-form] select:focus-visible,form[data-academy-form] textarea:focus-visible," +
        "form[data-academy-status] input:focus-visible{outline:3px solid #b8860b;outline-offset:2px}" +
        ".lfg-modcheck{scroll-margin-top:5.5rem;" +
        "scroll-margin-bottom:calc(5.5rem + env(safe-area-inset-bottom,0px))}" +
        ".lfg-modcheck .lfg-modcheck-opt{display:flex;align-items:center;gap:.65rem;" +
        "box-sizing:border-box;min-height:44px;padding:.55rem .8rem;cursor:pointer;border-radius:.6rem}" +
        ".lfg-modcheck .lfg-modcheck-opt:has(input:checked){background:#eef6f0}" +
        ".lfg-modcheck .lfg-modcheck-opt input,form[data-academy-form] input[type=checkbox]," +
        ".lfg-lesson-check input{width:24px;height:24px;flex:0 0 auto;margin:0;" +
        "accent-color:#146c50;cursor:pointer}" +
        ".lfg-lesson-check{display:inline-flex;align-items:center;justify-content:center;" +
        "box-sizing:border-box;min-width:44px;min-height:44px;vertical-align:middle;" +
        "margin-inline-end:.25rem;cursor:pointer}" +
        "form[data-academy-form] label:has(>input[type=checkbox]),.lfg-check-row{" +
        "display:flex;align-items:flex-start;gap:.65rem;box-sizing:border-box;" +
        "min-height:44px;padding:.45rem 0;cursor:pointer}" +
        "form[data-academy-form] input[type=text],form[data-academy-form] input[type=email]," +
        "form[data-academy-form] input[type=url],form[data-academy-form] input:not([type])," +
        "form[data-academy-form] select,form[data-academy-form] textarea," +
        "form[data-academy-status] input[type=text],form[data-academy-status] input:not([type]){" +
        "box-sizing:border-box;max-width:100%;min-height:44px;padding:.55rem .75rem;" +
        "font:inherit;font-size:1rem}" +
        ".lfg-modcheck .lfg-modcheck-row{display:flex;flex-wrap:wrap;gap:.6rem}" +
        "@media (prefers-color-scheme:dark){" +
        ".lfg-modcheck .lfg-modcheck-cancel{background:transparent;color:#9fd8ae;border-color:#9fd8ae}" +
        ".lfg-modcheck .lfg-modcheck-opt:has(input:checked){background:#173d29}" +
        ".lfg-modcheck .lfg-modcheck-opt input,form[data-academy-form] input[type=checkbox]," +
        ".lfg-lesson-check input{accent-color:#9fd8ae}" +
        "form[data-academy-form] input[type=text],form[data-academy-form] input[type=email]," +
        "form[data-academy-form] input[type=url],form[data-academy-form] input:not([type])," +
        "form[data-academy-form] select,form[data-academy-form] textarea," +
        "form[data-academy-status] input[type=text],form[data-academy-status] input:not([type]){" +
        "background:#102018;color:#e8f2ea;border:1.5px solid #5f8a6e;border-radius:.6rem}}";
      document.head.appendChild(st);
    } catch (e) { /* journey/exam CSS still applies */ }
  })();
  /* Anchor the module-check quiz; signature = inputs+buttons count,
     so message-only changes (e.g. "answer both first") never steal
     scroll/focus while the learner is working. */
  (function watchModuleCheck() {
    if (!window.MutationObserver || !document.body) return;
    var panel = null, li = null, sig = "";
    function signature(p) {
      return p.querySelectorAll("input").length + ":" +
        p.querySelectorAll("button").length;
    }
    function handle(p) {
      sig = signature(p);
      var first = p.querySelector("input[type=radio]") ||
        p.querySelector("button");
      /* Loading state (no controls yet): anchor only, keep focus
         where the learner ticked the lesson. */
      anchorTo(p, first);
    }
    function onMutations() {
      var p = document.querySelector(".lfg-modcheck");
      if (p && p !== panel) { panel = p; li = p.parentNode; handle(p); }
      else if (p && signature(p) !== sig) handle(p);
      else if (!p && panel) {
        var host = li;
        panel = null; li = null; sig = "";
        var ae = document.activeElement;
        if (ae && ae !== document.body) return;
        var box = host && host.querySelector(".lfg-lesson-check input");
        if (box && !box.disabled) { focusOnly(box); return; }
        focusOnly(document.querySelector(".lfg-journey-cta"));
      }
    }
    new MutationObserver(onMutations)
      .observe(document.body, { childList: true, subtree: true });
    onMutations();
  })();
  function show(el, text, ok) {
    if (!el) return;
    el.hidden = false;
    el.textContent = text;
    el.setAttribute("role", ok ? "status" : "alert");
    if (!ok) { el.setAttribute("tabindex", "-1"); anchorTo(el, el); }
    else anchorTo(el, null);
  }
  /* Native validation bubbles follow the browser language, not the
     page: set the message from the page language instead. */
  function localiseValidation(form) {
    form.querySelectorAll("input, select, textarea").forEach(function (field) {
      field.addEventListener("invalid", function () {
        var v = field.validity;
        field.setCustomValidity(
          v && v.typeMismatch && field.type === "email" ? T.email : T.required);
        field.setAttribute("aria-invalid", "true");
      });
      ["input", "change"].forEach(function (ev) {
        field.addEventListener(ev, function () {
          field.setCustomValidity("");
          field.removeAttribute("aria-invalid");
        });
      });
    });
  }
  document.querySelectorAll("form[data-academy-form]").forEach(function (form) {
    var kind = form.getAttribute("data-academy-form");
    var out = form.querySelector("[data-form-result]");
    localiseValidation(form);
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
            show(out, T.check + (j.error ? " [" + j.error + "]" : ""), false);
          }
        }).catch(function () {
          show(out, T.network, false);
        }).then(function () { if (btn) btn.disabled = false; });
    });
  });
  document.querySelectorAll("form[data-academy-status]").forEach(function (form) {
    var kind = form.getAttribute("data-academy-status");
    var out = form.querySelector("[data-form-result]");
    localiseValidation(form);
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
            show(out, T.not_found, false);
          }
        }).catch(function () { show(out, T.network, false); });
    });
  });
})();
