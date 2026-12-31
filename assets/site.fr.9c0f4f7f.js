/* Lead-Free Generation Organization — shared site script (10 Dec 2026).
   Works with JS off: content is visible by default and the contact form
   falls back to its plain POST action (which returns you to the page with a confirmation). */
(function () {
  "use strict";

  /* ---------- mobile menu (two levels) ---------- */
  var menuBtn = document.querySelector(".menu-btn"),
      mobileMenu = document.getElementById("mobile-menu");
  function closeMenu() {
    if (!mobileMenu || !menuBtn) return;
    mobileMenu.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Ouvrir le menu");
    /* Reset open submenus too: reopening the menu used to
       resurrect whichever submenu was expanded last time. */
    mobileMenu.querySelectorAll(".mm-sub-btn").forEach(function (b) {
      b.setAttribute("aria-expanded", "false");
      var sub = document.getElementById(b.getAttribute("aria-controls"));
      if (sub) sub.classList.remove("open");
    });
  }
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", function () {
      if (mobileMenu.classList.contains("open")) { closeMenu(); return; }
      mobileMenu.classList.add("open");
      menuBtn.setAttribute("aria-expanded", "true");
      menuBtn.setAttribute("aria-label", "Fermer le menu");
    });
    mobileMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
    document.addEventListener("keydown", function (ev) {
      /* Only when open: Escape anywhere else (search box, form
         field, desktop) must not steal focus to the menu button. */
      if (ev.key === "Escape" &&
          mobileMenu.classList.contains("open")) {
        closeMenu();
        menuBtn.focus();
      }
    });
    /* The panel lives inside the sticky header and can be a
       full screen tall, so left open it rides over the page
       while scrolling. Tapping the page itself dismisses it,
       like the desktop submenu already does; taps inside the
       panel (its search box, submenu buttons) and on the
       toggle keep it. (bfcache-menu-outside) */
    document.addEventListener("click", function (ev) {
      if (!mobileMenu.classList.contains("open")) return;
      if (mobileMenu.contains(ev.target) ||
          menuBtn.contains(ev.target)) return;
      closeMenu();
    });
    /* Back-button (bfcache) restore freezes the page as left:
       an open panel came back covering the page the visitor
       returned to. Close it on a persisted restore. */
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted) closeMenu();
    });
    /* Rotating/resizing past the desktop breakpoint (1280px,
       where the CSS hides the hamburger) used to leave the
       open mobile panel rendered under the desktop header
       with aria-expanded=true and no visible button to close
       it. Close it there; focus inside the panel moves to
       the desktop nav instead of being dropped. */
    var desktopMq = window.matchMedia("(min-width: 1280px)");
    var onDesktopMq = function (ev) {
      if (!ev.matches || !mobileMenu.classList.contains("open")) return;
      var hadFocus = mobileMenu.contains(document.activeElement);
      closeMenu();
      if (hadFocus) {
        var nav = document.getElementById("site-nav");
        if (nav) nav.focus();
      }
    };
    if (desktopMq.addEventListener)
      desktopMq.addEventListener("change", onDesktopMq);
    else if (desktopMq.addListener)
      desktopMq.addListener(onDesktopMq);
  }
  /* util-header2-2026-12-21: header languages dropdown.
     <details> toggles natively (no-JS works); JS syncs
     aria-expanded and adds outside-click / Escape close. */
  document.querySelectorAll("details.u-lang-wrap").forEach(function (d) {
    var sum = d.querySelector("summary.u-lang");
    if (!sum) return;
    d.addEventListener("toggle", function () {
      sum.setAttribute("aria-expanded", d.open ? "true" : "false");
    });
    document.addEventListener("click", function (ev) {
      if (d.open && !d.contains(ev.target)) d.open = false;
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && d.open) { d.open = false; sum.focus(); }
    });
    /* bfcache restore froze the dropdown open over the header. */
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted) d.open = false;
    });
  });
  /* mobile submenu toggle */
  document.querySelectorAll(".mm-sub-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var sub = document.getElementById(btn.getAttribute("aria-controls"));
      if (!sub) return;
      var open = sub.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  /* desktop submenu: CSS opens it on hover/focus-within as well
     as the click .open class, so aria-expanded must track the
     visual state, not just clicks. Closing while the pointer or
     focus is still inside needs .sub-closed, otherwise
     :hover/:focus-within reopens it at once (Escape included);
     the suppression lifts once both have left the wrap. */
  function subVisual(wrap) {
    return wrap.classList.contains("open") ||
      (!wrap.classList.contains("sub-closed") &&
       (wrap._subHover || wrap._subFocus));
  }
  function syncSub(wrap) {
    var b = wrap.querySelector(".sub-btn");
    if (b) b.setAttribute("aria-expanded",
                          subVisual(wrap) ? "true" : "false");
  }
  document.querySelectorAll(".has-sub").forEach(function (wrap) {
    var btn = wrap.querySelector(".sub-btn");
    if (!btn) return;
    wrap.addEventListener("mouseenter", function () {
      wrap._subHover = true; syncSub(wrap);
    });
    wrap.addEventListener("mouseleave", function () {
      wrap._subHover = false;
      if (!wrap._subFocus) wrap.classList.remove("sub-closed");
      syncSub(wrap);
    });
    wrap.addEventListener("focusin", function () {
      wrap._subFocus = true; syncSub(wrap);
    });
    wrap.addEventListener("focusout", function (ev) {
      if (wrap.contains(ev.relatedTarget)) return;
      wrap._subFocus = false;
      if (!wrap._subHover) wrap.classList.remove("sub-closed");
      syncSub(wrap);
    });
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (subVisual(wrap)) {
        wrap.classList.remove("open");
        wrap.classList.add("sub-closed");
      } else {
        wrap.classList.remove("sub-closed");
        wrap.classList.add("open");
      }
      syncSub(wrap);
    });
  });
  document.addEventListener("click", function (ev) {
    document.querySelectorAll(".has-sub.open").forEach(function (wrap) {
      if (!wrap.contains(ev.target)) {
        wrap.classList.remove("open");
        syncSub(wrap);
      }
    });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    document.querySelectorAll(".has-sub").forEach(function (wrap) {
      if (!subVisual(wrap)) return;
      var b = wrap.querySelector(".sub-btn");
      var inside = b && wrap.contains(document.activeElement);
      wrap.classList.remove("open");
      wrap.classList.add("sub-closed");
      if (inside) b.focus();
      syncSub(wrap);
    });
  });

  /* bfcache restore: a submenu left open (or suppressed)
     came back frozen over the returned-to page. */
  window.addEventListener("pageshow", function (ev) {
    if (!ev.persisted) return;
    document.querySelectorAll(".has-sub").forEach(function (wrap) {
      wrap.classList.remove("open");
      wrap.classList.remove("sub-closed");
      wrap._subHover = false;
      wrap._subFocus = false;
      syncSub(wrap);
    });
  });

  /* ---------- toast ---------- */
  var toast = document.getElementById("toast"), toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 5000);
  }

  /* bfcache restore: the toast timer froze with the page,
     so a toast left up stayed up on return. */
  window.addEventListener("pageshow", function (ev) {
    if (!ev.persisted || !toast) return;
    if (toastTimer) clearTimeout(toastTimer);
    toast.classList.remove("show");
  });

  /* ---------- contact form: preset + submit ---------- */
  var AS_MAP = {
    partner: "Country partner applicant",
    "country-partner": "Country partner applicant",
    funder: "Funder / sponsor",
    knowledge: "Expert / researcher",
    contributor: "Expert / researcher",
    "knowledge-contributor": "Expert / researcher",
    policy: "International organisation — policy / partnership",
    media: "Media"
  };
  /* Apply each preset value once. This runs again on every
     hashchange, and the contact page carries in-page anchors
     (#main, #languages, #site-footer): without the guard, a
     visitor who changed the category and then clicked an anchor
     had it silently reset to the ?as= preset. A different
     preset arriving in the hash still applies. */
  var lastAsApplied = null;
  function applyAsParam() {
    var as = null;
    try { as = new URLSearchParams(window.location.search).get("as"); } catch (e) {}
    if (!as) {
      var hash = window.location.hash || "", qi = hash.indexOf("?");
      if (qi >= 0) {
        try { as = new URLSearchParams(hash.slice(qi + 1)).get("as"); } catch (e) {}
      }
    }
    if (!as || !AS_MAP[as] || as === lastAsApplied) return;
    var sel = document.getElementById("c-cat");
    if (sel) { sel.value = AS_MAP[as]; lastAsApplied = as; }
  }
  applyAsParam();
  window.addEventListener("hashchange", applyAsParam);

  var form = document.getElementById("contact-form");
  if (form) {
    /* Live character count for the 1,500-character message limit: the
       note under the textarea states the limit, but maxlength truncates
       a long paste silently; the counter shows (n / 1,500) as you type.
       Plain text inside the aria-describedby note -- no live region, so
       screen readers are not interrupted on every keystroke. */
    var msgBox = document.getElementById("c-msg"),
        msgCount = document.getElementById("c-msg-count");
    if (msgBox && msgCount) {
      var updateMsgCount = function () {
        msgCount.textContent = "(" + msgBox.value.length + " / 1,500)";
      };
      msgBox.addEventListener("input", updateMsgCount);
      form.addEventListener("reset", function () {
        setTimeout(updateMsgCount, 0);
      });
      updateMsgCount();
    }
    /* thank-you / failure after the plain-POST redirect back here
       (?sent=1 / ?send=failed from /api/contact) */
    var sent = null, sendFailed = null, sentVia = null;
    try {
      var qs = new URLSearchParams(window.location.search);
      sent = qs.get("sent");
      sendFailed = qs.get("send");
      sentVia = qs.get("via");
    } catch (e) {}
    if (sent === "1") {
      var thanks = document.getElementById("form-sent");
      if (thanks) { thanks.hidden = false; thanks.focus(); }
      showToast("Merci — votre message a été envoyé.");
    }
    /* A newsletter failure is tagged via=newsletter and belongs
       to the footer form below, even on this page: without the
       tag it showed this form's error box and told the visitor
       their message had failed when their signup had. */
    if (sendFailed === "failed" && sentVia !== "newsletter") {
      var errBox0 = document.getElementById("form-error");
      if (errBox0) { errBox0.hidden = false; errBox0.setAttribute("tabindex", "-1"); errBox0.focus(); }
    }
    /* Submit via fetch when JS is available: immediate feedback while the
       form service answers. No-JS browsers still use the plain
       POST redirect above, so the form keeps working with JS off. */
    var btn = document.getElementById("form-submit-btn"),
        status = document.getElementById("form-status"),
        errBox = document.getElementById("form-error"),
        thanksBox = document.getElementById("form-sent"),
        submitting = false, slowTimer = null;
    var submitLabel = btn ? btn.textContent : "";
    /* bfcache restore mid-send froze the button disabled on
       "Sending..." with the submitting guard stuck true, so
       the returned-to form could never be sent again. The
       fetch does not survive the freeze; reset to a sendable
       form with the visitor's text still in place. */
    window.addEventListener("pageshow", function (ev) {
      if (!ev.persisted || !submitting) return;
      submitting = false;
      if (slowTimer) clearTimeout(slowTimer);
      if (status) status.hidden = true;
      if (btn) { btn.disabled = false; btn.textContent = submitLabel; }
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (submitting) return;
      submitting = true;
      if (errBox) errBox.hidden = true;
      if (thanksBox) thanksBox.hidden = true;
      var origLabel = btn ? btn.textContent : "";
      if (btn) { btn.disabled = true; btn.textContent = "Envoi en cours…"; }
      if (status) { status.textContent = "Envoi de votre message…"; status.hidden = false; }
      /* After 60s with no answer, say so — but never abort: the
         submission may still complete server-side, and failing early
         risks a duplicate if the visitor resubmits. */
      slowTimer = setTimeout(function () {
        if (status && submitting) status.textContent = "Envoi toujours en cours — le service de formulaire répond lentement. Veuillez patienter encore un peu.";
      }, 60000);
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { "Accept": "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("Form HTTP " + res.status);
          return res;
        })
        .then(function () {
          clearTimeout(slowTimer);
          submitting = false;
          if (status) status.hidden = true;
          if (thanksBox) thanksBox.hidden = false;
          /* reset() also returns the two selects to their
             page defaults (category to the first option,
             preferred language to the page language), so a
             second message after a successful send was
             silently re-categorised -- a Media enquiry
             became a country-partner application. Keep the
             visitor's own choices across the reset. */
          var catSel = document.getElementById("c-cat"),
              langSel = document.getElementById("c-lang"),
              keepCat = catSel ? catSel.value : null,
              keepLang = langSel ? langSel.value : null;
          form.reset();
          if (catSel && keepCat) catSel.value = keepCat;
          if (langSel && keepLang) langSel.value = keepLang;
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
          showToast("Merci — votre message a été envoyé.");
          /* Move focus to the confirmation (tabindex=-1, role=status),
             mirroring the error path: scroll alone left keyboard and
             screen-reader users on the re-enabled Send button with no
             sign the reset form had actually been sent. */
          if (thanksBox) thanksBox.focus();
        })
        .catch(function () {
          clearTimeout(slowTimer);
          submitting = false;
          if (status) status.hidden = true;
          if (errBox) { errBox.hidden = false; errBox.setAttribute("tabindex", "-1"); errBox.focus(); }
          if (btn) { btn.disabled = false; btn.textContent = origLabel; }
        });
    });
  }

  /* ---------- newsletter form (footer) ---------- */
  /* Posts to /api/contact with intent=newsletter; the function replies
     ?subscribed=1 (not ?sent=1) so this never shows the contact form's
     thank-you box. With JS off the plain POST still works and the
     redirect lands on #newsletter. */
  var NEWSLETTER_THANKS = "Merci — votre demande d'inscription a été envoyée.";
  var NEWSLETTER_ERROR = "L'envoi a échoué. Veuillez réessayer, ou écrivez-nous directement à contact@leadfreegeneration.org.";
  var nlForm = document.getElementById("newsletter-form");
  if (nlForm) {
    /* One note element carries both outcomes; the text is set
       every time, so an error never leaves thanks wording (or
       the reverse) behind for the next attempt. */
    function showNewsletterNote(text) {
      var note = document.getElementById("newsletter-sent");
      if (!note) return;
      note.textContent = text;
      note.hidden = false;
      note.setAttribute("tabindex", "-1");
      note.focus();
    }
    var subbed = null, nlFailed = null, nlVia = null;
    try {
      var nlQs = new URLSearchParams(window.location.search);
      subbed = nlQs.get("subscribed");
      nlFailed = nlQs.get("send");
      nlVia = nlQs.get("via");
    } catch (e) {}
    if (subbed === "1") {
      showNewsletterNote(NEWSLETTER_THANKS);
      showToast(NEWSLETTER_THANKS);
    }
    /* A failed no-JS signup redirects back here with
       ?send=failed&via=newsletter. Only the contact page read
       send=failed (for its own error box), so on every other
       page the failure was silent and the address lost, and on
       the contact page itself the signup failure was blamed on
       the message form. Show it by the newsletter form; an
       untagged send=failed without a contact form (an older
       landing) still shows here, and the contact form's own
       failure keeps its error box, not both. */
    if (nlFailed === "failed" &&
        (nlVia === "newsletter" ||
         !document.getElementById("contact-form"))) {
      showNewsletterNote(NEWSLETTER_ERROR);
    }
    var nlSubmitting = false;
    var nlBtn0 = nlForm.querySelector('button[type="submit"]');
    var nlLabel0 = nlBtn0 ? nlBtn0.textContent : "";
    /* Same bfcache freeze as the contact form: a signup left
       mid-send came back disabled and unsubmittable. */
    window.addEventListener("pageshow", function (ev) {
      if (!ev.persisted || !nlSubmitting) return;
      nlSubmitting = false;
      if (nlBtn0) { nlBtn0.disabled = false; nlBtn0.textContent = nlLabel0; }
    });
    nlForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      /* Guard like the contact form: a double click must not send
         two subscription requests. */
      if (nlSubmitting) return;
      nlSubmitting = true;
      var nlNote = document.getElementById("newsletter-sent");
      if (nlNote) nlNote.hidden = true;
      var nlBtn = nlForm.querySelector('button[type="submit"]');
      var nlLabel = nlBtn ? nlBtn.textContent : "";
      if (nlBtn) { nlBtn.disabled = true; nlBtn.textContent = "Envoi en cours…"; }
      fetch(nlForm.action, { method: "POST", body: new FormData(nlForm), headers: { "Accept": "application/json" } })
        .then(function (res) { if (!res.ok) throw new Error("Form HTTP " + res.status); return res; })
        .then(function () {
          nlSubmitting = false;
          if (nlBtn) { nlBtn.disabled = false; nlBtn.textContent = nlLabel; }
          nlForm.reset();
          showNewsletterNote(NEWSLETTER_THANKS);
          showToast(NEWSLETTER_THANKS);
        })
        .catch(function () {
          /* No plain-submit fallback: re-POSTing can duplicate
             a signup the server did process, and a second
             failure landed on the silent ?send=failed. Say so
             here and let the visitor retry. */
          nlSubmitting = false;
          if (nlBtn) { nlBtn.disabled = false; nlBtn.textContent = nlLabel; }
          showNewsletterNote(NEWSLETTER_ERROR);
        });
    });
  }

  /* ---------- site search (/search/?q=) ---------- */
  /* The index URL comes from window.LFG_SEARCH_INDEX, set by the page
     template (assets/search-index.<lang>.json). Search is client-side
     only: with JS off the search page explains that and links to the
     sitemap instead. */
  var SEARCH_STRINGS = {
    noResults: "Aucun résultat trouvé. Essayez un autre mot, ou parcourez le plan du site.",
    loadError: "La recherche n'a pas pu se charger. Veuillez réessayer, ou parcourez le plan du site.",
    resultsFor: "résultats pour",
    resultFor: "résultat pour",
    resultsFew: "résultats pour",
    showMore: "Afficher plus de résultats",
    pluralRule: "binary"
  };
  /* Plural rule for the results count. "binary" (default): 1 singular,
     else plural. "ru": by last digit -- 21/31/101 singular,
     22-24/32-34 few, 11-14 and the rest many. "ar": 1 singular,
     2 dual, 3-10 plural, 11+ singular. resultsFew is only read when the
     rule is "ru" or "ar", so its English literal is never displayed. */
  function pluralResults(n) {
    var r = SEARCH_STRINGS.pluralRule;
    if (r === "ru") {
      var d = n % 10, h = n % 100;
      if (d === 1 && h !== 11) return SEARCH_STRINGS.resultFor;
      if (d >= 2 && d <= 4 && (h < 12 || h > 14))
        return SEARCH_STRINGS.resultsFew;
      return SEARCH_STRINGS.resultsFor;
    }
    if (r === "ar") return n === 1 ? SEARCH_STRINGS.resultFor
      : (n === 2 ? SEARCH_STRINGS.resultsFew
      : (n >= 3 && n <= 10 ? SEARCH_STRINGS.resultsFor : SEARCH_STRINGS.resultFor));
    return n === 1 ? SEARCH_STRINGS.resultFor : SEARCH_STRINGS.resultsFor;
  }
  var searchResults = document.getElementById("search-results"),
      searchStatus = document.getElementById("search-status"),
      searchInput = document.getElementById("search-page-q");
  /* Fold diacritics so a query typed without them still matches
     accented text (vi "nguon chi" -> "nguồn chì", es "ninos" ->
     "niños"): Latin combining marks, Vietnamese đ, and Arabic
     harakat only; Devanagari/Bengali marks are left alone.
     Units fold too: the micro sign and Greek mu become "u" and
     subscript/superscript digits become plain digits, because
     visitors without those keys type "ug/dL" and "CO2" -- on the
     live English index that matched 0 pages, against 81 for
     "µg/dL" and 18 for "CO₂". Every mapping is one character to
     one character, so the snippet/highlight index maps hold. */
  /* Traditional Chinese folds to simplified
     (search-zh-traditional): the zh index is
     simplified, so a Taiwan/Hong Kong visitor
     typing 兒童 / 鉛 / 電池
     matched 0 pages against 96/95/97 for the
     simplified forms on the live zh index.
     Table: Unihan kSimplifiedVariant restricted
     to simplified characters in the zh index
     vocabulary, 764 pairs, one character to one
     character so the snippet/highlight index
     maps hold; characters shared by both scripts
     are untouched. */
  var ZH_TRAD =
      "丟並乾亂亞併來侖係個們倫側偽傘備傢傭傳傷傾僅僑僞價儀億儉儘償優儲兒內兩冊凈凍別刪則剋剛剝創劃劑動務勝勞勢勵勻匯區協卻厠參" +
      "員問啓啟喪單嗎嘔嘗噁噠噴噸噹嚇嚮嚴囌國圍園圓圖團埰執堅報場塊塗塵墊墜墻壓壞壺壽夠夥奧奪奬妝婦嬰學實寧審寫寬寵寶將專尋對導" +
      "尷屆屜層屬崗師帶幣幫幹幺幾庫廁廚廠廢廣張強彆彈彌彎彙後徑從復徵恆惡愛態慣慮憂憊憑憲憶應懲懷懼戠戰戶拋捲掃掙採揀換揮損摺摻" +
      "撐撣撥撫撿擁擇擊擔據擠擰擱擴擺擾攔攜攝攤攪敗敘敵數斷於時暫曆曏書會東柵桿條棄業極榮構槍樂樓標樞樣樹橋機橫檔檢檯檻櫃欄權歐" +
      "歡歲歷歸殘殻殼毀氣氫決沒沖況涼淺減測準溝溫滅滌滲滾滿漸潔潛潤潰澆濃濕濟濫濺濾瀏瀰灑灘災為無煉煙煩熒熱燈燒營爐爛爭爲爾牆牽" +
      "狀狹猶獎獨獲獻現環產産畫異當疊療癇癥癲發盞盡監盤眾睏瞞瞭確碼磚礎礙礦禮稅種稱穀積穩穫窮競筆節範築篩簡簽籌籤籲糰糾紀約紅納" +
      "紐純紙級紡細紹終組結絕絡給絨統絲絶經綠綫維綱網綿緊緑緒線緣編緩練緻縛縮縴總績織繞繪繫繳繼續纍纔纖纜罰羅義習聞聯聲職聽肅脅" +
      "脈脫脹腎腦腳腸膚膠臉臟臨臺與興舉舊艙莊莖華萬葉著葯蓋薑薦薩藉藍藝藥蘇處虛號蝕衆術衕衚衛衝衹裏補裝裡製複襬襯覆見規視親覺覽" +
      "觀觸訂計訊討訓記訝訟訪設許訴診註評詞詢試話該詳誇誌認誕誘語誠誤說説誰課調談請諒論諱諸諾謀謂講謝謠謡謹證識譜譫譯議譴護譽讀" +
      "變讓負財貢貧貨貫責貴買費貼貿賃資賓賠賣賦質賬賴購贈贊贏趕趨跡踐蹣蹤躍車軟較載輓輔輕輛輪輯輸轄轉辦辭辯農迴這連進運過達違遙" +
      "遞遠適遲遷選遺邁還邊邏郵鄉鄰醫釀釋針鈉鈍鈕鈣鈷鉛鉻銀銅銘銜銷銻鋅鋰鋼錄錘錠錢錨錯録錶鍋鍵鍾鎂鎘鎮鎳鏇鏈鏡鐘鐵鑒鑰鑽長門閉" +
      "開閑閒間閤閥閱閲閾闆關闡陣陰陳陽隊階際隨險隱隸隻雖雙雜雞離難電霧靜鞦韆韋響頁頂項順須預頒領頭頻顆題額顏顔願類顧顯風颱颳飛" +
      "飪飲飽飾餅養餓餘餾饋馬駐駕駛騰驅驗驚驟髒體髮鬆鬍鬚鬥鬱魯鮮鷄鹽麗麯麵麼麽黃點鼕齊齒齡齣龍";
  var ZH_SIMP =
      "丢并干乱亚并来仑系个们伦侧伪伞备家佣传伤倾仅侨伪价仪亿俭尽偿优储儿内两册净冻别删则克刚剥创划剂动务胜劳势励匀汇区协却厕参" +
      "员问启启丧单吗呕尝恶哒喷吨当吓向严苏国围园圆图团采执坚报场块涂尘垫坠墙压坏壶寿够伙奥夺奖妆妇婴学实宁审写宽宠宝将专寻对导" +
      "尴届屉层属岗师带币帮干么几库厕厨厂废广张强别弹弥弯汇后径从复征恒恶爱态惯虑忧惫凭宪忆应惩怀惧只战户抛卷扫挣采拣换挥损折掺" +
      "撑掸拨抚捡拥择击担据挤拧搁扩摆扰拦携摄摊搅败叙敌数断于时暂历向书会东栅杆条弃业极荣构枪乐楼标枢样树桥机横档检台槛柜栏权欧" +
      "欢岁历归残壳壳毁气氢决没冲况凉浅减测准沟温灭涤渗滚满渐洁潜润溃浇浓湿济滥溅滤浏弥洒滩灾为无炼烟烦荧热灯烧营炉烂争为尔墙牵" +
      "状狭犹奖独获献现环产产画异当叠疗痫症癫发盏尽监盘众困瞒了确码砖础碍矿礼税种称谷积稳获穷竞笔节范筑筛简签筹签吁团纠纪约红纳" +
      "纽纯纸级纺细绍终组结绝络给绒统丝绝经绿线维纲网绵紧绿绪线缘编缓练致缚缩纤总绩织绕绘系缴继续累才纤缆罚罗义习闻联声职听肃胁" +
      "脉脱胀肾脑脚肠肤胶脸脏临台与兴举旧舱庄茎华万叶着药盖姜荐萨借蓝艺药苏处虚号蚀众术同胡卫冲只里补装里制复摆衬复见规视亲觉览" +
      "观触订计讯讨训记讶讼访设许诉诊注评词询试话该详夸志认诞诱语诚误说说谁课调谈请谅论讳诸诺谋谓讲谢谣谣谨证识谱谵译议谴护誉读" +
      "变让负财贡贫货贯责贵买费贴贸赁资宾赔卖赋质账赖购赠赞赢赶趋迹践蹒踪跃车软较载挽辅轻辆轮辑输辖转办辞辩农回这连进运过达违遥" +
      "递远适迟迁选遗迈还边逻邮乡邻医酿释针钠钝钮钙钴铅铬银铜铭衔销锑锌锂钢录锤锭钱锚错录表锅键钟镁镉镇镍旋链镜钟铁鉴钥钻长门闭" +
      "开闲闲间合阀阅阅阈板关阐阵阴陈阳队阶际随险隐隶只虽双杂鸡离难电雾静秋千韦响页顶项顺须预颁领头频颗题额颜颜愿类顾显风台刮飞" +
      "饪饮饱饰饼养饿余馏馈马驻驾驶腾驱验惊骤脏体发松胡须斗郁鲁鲜鸡盐丽曲面么么黄点冬齐齿龄出龙";
  var ZH_TRAD_RE = new RegExp("[" + ZH_TRAD + "]", "g");
  function foldSearch(s) {
    /* Script variants fold too, because visitors type on their
       own keyboard, not the site's: French oe/ae ligatures
       ("oeuvre" matched 0 pages, the ligature form 6), Arabic
       alef/teh-marbuta/alef-maksura and hamza carriers typed
       plain (plain-alef "children" 0, hamza form 65), Urdu
       yeh/kaf/heh typed with the Arabic letters (0 against
       40/113/112), tatweel, Arabic/Urdu/Hindi/Bengali digits
       typed native (digit five 0 against 137+ pages with
       western 5), and fullwidth Latin/digits from a Chinese
       IME (0 against 15/247). Urdu bari yeh is left distinct:
       it is a different word ending, not a keyboard variant.
       Ligature expansion is safe: the snippet/highlight index
       maps already record one entry per folded character. */
    return (s || "").toLowerCase().replace(/đ/g, "d")
      .replace(ZH_TRAD_RE, function (c) {
        return ZH_SIMP.charAt(ZH_TRAD.indexOf(c));
      })
      /* Typographic punctuation folds to the keyboard form
         (search-typo-punct): phone keyboards autocorrect
         "children's" to the curly apostrophe and pasted text
         carries en/em dashes, but the index uses straight
         marks -- on the live English index the curly form
         matched 0 pages against 87, "lead\u2013acid" 0 against
         109, French "l\u2019enfant" 0 against 5. One character
         to one character, so the index maps hold. */
      .replace(/[\u2018\u2019\u201a\u201b\u02bc\u0060\u00b4\u2032]/g, "'")
      .replace(/[\u201c\u201d\u201e\u00ab\u00bb\u2033]/g, '"')
      .replace(/[\u2010-\u2015\u2212\u00ad]/g, "-")
      /* Internal punctuation is not a word boundary the
         visitor must reproduce (search-internal-punct):
         typing without the apostrophe matched nothing --
         "childrens" 0 pages against 87 for "children's" on
         the live English index, "dont" 0 against 30, French
         "nest" missed the 60 pages writing "n'est" -- and a
         hyphenated query missed the spaced spelling:
         "blood-lead" 11 against 97 for "blood lead",
         "lead-acid" 109 against 120 pages carrying both
         words, "who/ihme" 54 against every page carrying
         both names. The apostrophe drops out entirely and
         hyphen/slash fold to a space, on the query and the
         index alike, so the two spellings are one search;
         the phrase bonus still ranks the exact compound
         first. The snippet/highlight index maps record one
         entry per folded character, so a dropped apostrophe
         (like the tatweel below) keeps the marks aligned. */
      .replace(/'/g, "")
      .replace(/[-/]/g, " ")
      /* The rest of the keyboard is separators too
         (search-separator-punct): underscore, plus,
         ampersand, colon, semicolon, brackets, @, #,
         star, bar, tilde and equals typed between
         words matched nothing -- "lead_free",
         "lead+paint", "who&ihme" and "lead:paint"
         0 pages against 139/48/56/48 for the spaced
         forms on the live English index, vi
         "tre_em" 0 against 169, zh enumeration
         comma and fullwidth plus 0, es inverted
         question mark 0. Fullwidth ASCII folds to
         ASCII first, so a CJK IME's punctuation
         (and letters/digits) is the same search.
         Currency, percent, arrows, CJK/Arabic/
         Devanagari sentence marks and zero-width
         spaces pasted between words separate too;
         the degree sign drops ("25°C" = "25c") and
         the multiplication sign is the letter x
         visitors type ("3×5" = "3x5"). */
      .replace(/[\uff01-\uff5e]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xfee0);
      })
      .replace(/['`]/g, "")
      .replace(/[-/]/g, " ")
      .replace(/[,\u060c\uff0c\u066b\u066c]/g, ".")
      .replace(/[\u00d7]/g, "x")
      .replace(/\u00b0/g, "")
      .replace(/\u00ba/g, "o").replace(/\u00aa/g, "a")
      .replace(/[_+&|\\~=#@*:;!?¡¿()\[\]{}<>"•·…$%^¢£¤¥€₹৳₽₩₺₫§¶†‡‰±≈≠≤≥÷←→↑↓⇒«»\u061f\u061b\u066a\u066d\u0964\u0965\u3001\u3002\u3008-\u3011\u30fb\uff61-\uff65\u00a0\u2000-\u200b\u202f\u2060\u3000\ufeff]/g, " ")
      /* Decimal/thousands separators fold to the dot
         (search-decimal-sep): vi/fr/es/pt/id/ru write
         decimals with a comma, but the index mixes both
         forms, so on the live indexes "40,4" matched
         7 vi / 10 fr pages and "40.4" 5 / 5, against
         11 / 14 for the union; "1.000.000" matched 4 vi
         pages against 15 for the union. The Arabic
         decimal/thousands marks and the fullwidth comma
         fold the same way. One character to one
         character, so the index maps hold, and a
         sentence comma folding to a dot changes no word
         match: edge punctuation is stripped either way. */
      .replace(/\u0153/g, "oe").replace(/\u00e6/g, "ae")
      .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
      .replace(/\u0629/g, "\u0647")
      .replace(/[\u0649\u06cc]/g, "\u064a")
      .replace(/\u06a9/g, "\u0643")
      .replace(/[\u06c1\u06be]/g, "\u0647")
      .replace(/\u0624/g, "\u0648")
      .replace(/\u0626/g, "\u064a")
      .replace(/\u0640/g, "")
      .replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f\u09e6-\u09ef]/g,
        function (c) {
          return String("\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f\u09e6\u09e7\u09e8\u09e9\u09ea\u09eb\u09ec\u09ed\u09ee\u09ef".indexOf(c) % 10);
        })
      .replace(/[\uff10-\uff19\uff41-\uff5a]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xfee0);
      })
      .replace(/[\u00b5\u03bc]/g, "u")
      .replace(/[\u2080-\u2089]/g, function (c) {
        return String(c.charCodeAt(0) - 0x2080);
      })
      .replace(/[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]/g,
        function (c) {
          return "0123456789"["\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079".indexOf(c)];
        })
      .normalize("NFD")
      .replace(/[\u0300-\u036f\u064b-\u0652]/g, "")
      /* A dot between two letters is a separator the
         visitor typed instead of a space, or the dot
         in an email/domain typed whole: "lead.paint"
         and "lead，paint" matched 0 pages against 48
         for "lead paint". A dot between digits is a
         decimal and stays, so "40.4" is unchanged;
         the snippet/highlight per-character fold sees
         a lone dot with no letter neighbours and keeps
         it, so decimal needles still mark. Two passes
         split chains ("a.b.c"). An ellipsis run is a
         separator too. */
      .replace(/\.{2,}/g, " ")
      .replace(/([a-z\u0400-\u04ff\u0621-\u064a\u066e-\u06d3\u0900-\u097f\u0980-\u09ff\u4e00-\u9fff])\.([a-z\u0400-\u04ff\u0621-\u064a\u066e-\u06d3\u0900-\u097f\u0980-\u09ff\u4e00-\u9fff])/g, "$1 $2")
      .replace(/([a-z\u0400-\u04ff\u0621-\u064a\u066e-\u06d3\u0900-\u097f\u0980-\u09ff\u4e00-\u9fff])\.([a-z\u0400-\u04ff\u0621-\u064a\u066e-\u06d3\u0900-\u097f\u0980-\u09ff\u4e00-\u9fff])/g, "$1 $2");
  }
  /* Snippet/highlight fold one character at a time to
     keep the index map, and foldSearch runs ~30 regex
     passes: building 48 results folded ~47k characters
     that way (~220ms on a desktop) although the distinct
     characters number a few hundred. Memoise the pure
     per-character fold; output is identical character
     for character. (search-fold-cache) */
  var foldCharCache = {};
  function foldChar(c) {
    var f = foldCharCache[c];
    if (f === undefined) f = foldCharCache[c] = foldSearch(c);
    return f;
  }
  /* Edge punctuation is not part of the word: '"lead paint"',
     "(lead)", "lead!" and "children." used to match nothing (or
     only pages carrying that exact mark), because the token kept
     its quotes/brackets/sentence mark. Strip marks from the
     edges of each folded word -- internal punctuation has
     already folded to spaces or dropped out above, so
     "lead-acid", "children's" and "µg/dL" arrive as the
     words lead/acid, childrens and ug/dl. A
     punctuation-only query yields no words. */
  function searchWords(q) {
    var edge = /^[.,;:!?()\[\]{}<>"'\u2018\u2019\u201c\u201d\u00ab\u00bb\-\u2013\u2014\/\\|@#$%^&*_+=~`\u2022\u00b7\u2026\u061f\u060c\u061b\u3002\u3001\uff0c\uff01\uff1f\uff1a\uff1b\u300c\u300d\u300e\u300f\uff08\uff09\u3010\u3011]+|[.,;:!?()\[\]{}<>"'\u2018\u2019\u201c\u201d\u00ab\u00bb\-\u2013\u2014\/\\|@#$%^&*_+=~`\u2022\u00b7\u2026\u061f\u060c\u061b\u3002\u3001\uff0c\uff01\uff1f\uff1a\uff1b\u300c\u300d\u300e\u300f\uff08\uff09\u3010\u3011]+$/g;
    return foldSearch(q).split(/\s+/).map(function (w) {
      return w.replace(edge, "");
    }).filter(Boolean);
  }
  function searchSnippet(entry, q) {
    var hay = (entry.lede || "") + " " + (entry.text || "");
    /* Fold with an index map: stripping combining marks shortens
       the string, so a folded index is not an original index. */
    var folded = "", posMap = [];
    for (var k = 0; k < hay.length; k++) {
      var f = foldChar(hay[k]);
      for (var j = 0; j < f.length; j++) { folded += f[j]; posMap.push(k); }
    }
    /* Multi-word queries rarely occur as an exact phrase ("blood
       lead children" matches 123 pages, the phrase itself none),
       so fall back to the longest word -- the most specific one --
       instead of giving up and showing the lede. */
    var needles = [searchWords(q).join(" ")].concat(
      searchWords(q)
        .sort(function (a, b) { return b.length - a.length; }))
      .filter(Boolean);
    var fi = -1;
    for (var nI = 0; nI < needles.length && fi < 0; nI++) {
      fi = folded.indexOf(needles[nI]);
    }
    var i = fi < 0 ? -1 : posMap[fi];
    if (i < 0) return entry.lede || "";
    var start = Math.max(0, i - 60);
    return (start > 0 ? "… " : "") + hay.slice(start, start + 200) +
           (start + 200 < hay.length ? " …" : "");
  }
  /* Highlight the matched words in a result title/snippet:
     plain-text results gave no sign why a page matched, worst
     for multi-word queries where the snippet shows only one
     word. Built from text nodes + <mark>, never innerHTML, so
     index text cannot inject markup. Folded with an index map
     like the snippet, so a query typed without diacritics marks
     the accented original. Overlapping matches merge; capped
     so a one-letter query cannot shred the snippet. */
  function appendHighlighted(el, text, q) {
    text = text || "";
    var words = searchWords(q);
    if (!words.length) { el.textContent = text; return; }
    var folded = "", posMap = [];
    for (var k = 0; k < text.length; k++) {
      var f = foldChar(text[k]);
      for (var j = 0; j < f.length; j++) { folded += f[j]; posMap.push(k); }
    }
    var spans = [];
    words.forEach(function (w) {
      var at = 0, fi;
      while ((fi = folded.indexOf(w, at)) >= 0 && spans.length < 40) {
        spans.push([fi, fi + w.length]); at = fi + w.length;
      }
    });
    if (!spans.length) { el.textContent = text; return; }
    spans.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var merged = [spans[0]];
    spans.slice(1).forEach(function (s) {
      var last = merged[merged.length - 1];
      if (s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
      else merged.push(s);
    });
    var cursor = 0;
    merged.forEach(function (s) {
      var start = posMap[s[0]], end = posMap[s[1] - 1] + 1;
      /* Trailing combining marks folded away belong to the
         marked letter (decomposed accents, Arabic harakat). */
      while (end < text.length &&
             /[\u0300-\u036f\u064b-\u0652]/.test(text[end])) end++;
      if (start > cursor)
        el.appendChild(document.createTextNode(text.slice(cursor, start)));
      var m = document.createElement("mark");
      m.textContent = text.slice(start, end);
      el.appendChild(m);
      cursor = end;
    });
    if (cursor < text.length)
      el.appendChild(document.createTextNode(text.slice(cursor)));
  }
  var searchIndexPromise = null, searchSeq = 0,
      searchDefaultStatus = searchStatus ? searchStatus.textContent : "";
  function runSearch(q, fromInput) {
    if (!searchResults || !window.LFG_SEARCH_INDEX) return;
    if (searchInput && !fromInput) searchInput.value = q;
    var seq = ++searchSeq;
    if (!q || !searchWords(q).length) {
      searchResults.innerHTML = "";
      searchResults.removeAttribute("aria-busy");
      if (searchStatus) searchStatus.textContent = searchDefaultStatus;
      return;
    }
    searchResults.setAttribute("aria-busy", "true");
    if (!searchIndexPromise) {
      searchIndexPromise = fetch(window.LFG_SEARCH_INDEX)
        .then(function (res) {
          if (!res.ok) throw new Error("Search index HTTP " + res.status);
          return res.json();
        });
    }
    searchIndexPromise.then(function (entries) {
      if (seq !== searchSeq) return;
      searchResults.removeAttribute("aria-busy");
      var words = searchWords(q);
      var phrase = words.join(" ");
      /* Rank, do not just list in index order: "lead paint" used
         to open with listing/sitemap pages that merely mention
         both words, ahead of the Lead in paint explainer. Title
         matches outweigh lede, lede outweighs body; the exact
         phrase adds a bonus at each level. Ties keep index order. */
      var hits = [];
      entries.forEach(function (e, idx) {
        /* Fold each entry once, not on every keystroke:
           the live English index is 250 entries / 657,652
           characters and refolding all of it cost ~67ms
           per debounced keystroke on a desktop, several
           times that on a phone, for identical output --
           foldSearch is pure and the entries are the same
           objects from the cached index promise.
           (search-fold-cache) */
        if (e._foldT === undefined) {
          e._foldT = foldSearch(e.title || "");
          e._foldL = foldSearch(e.lede || "");
          e._foldX = foldSearch(e.text || "");
        }
        var t = e._foldT, l = e._foldL, x = e._foldX;
        var hay = t + " " + l + " " + x;
        if (!words.every(function (w) { return hay.indexOf(w) >= 0; })) return;
        var score = 0;
        words.forEach(function (w) {
          if (t.indexOf(w) >= 0) score += 10;
          if (l.indexOf(w) >= 0) score += 3;
          if (x.indexOf(w) >= 0) score += 1;
        });
        if (words.length > 1) {
          if (t.indexOf(phrase) >= 0) score += 20;
          if (l.indexOf(phrase) >= 0) score += 8;
          if (x.indexOf(phrase) >= 0) score += 4;
        }
        hits.push({ e: e, score: score, idx: idx });
      });
      hits.sort(function (a, b) {
        return b.score - a.score || a.idx - b.idx;
      });
      hits = hits.map(function (h) { return h.e; });
      var n = hits.length;
      if (searchStatus) {
        searchStatus.textContent = n === 0 ? SEARCH_STRINGS.noResults
          : n + " " + pluralResults(n) +
            " \u201c" + q + "\u201d.";
      }
      searchResults.innerHTML = "";
      if (!n) return;
      var ul = document.createElement("ul");
      ul.className = "search-list";
      /* Render in batches of 50 (search-show-more-2026-12-20):
         a common word matches most of the 402-entry index
         ("lead" = 389 hits) and building every result node at
         once is slow on a phone and buries the best matches.
         The status line still reports the full count; the
         button reveals the next batch in rank order. */
      var shown = 0;
      function renderBatch() {
        hits.slice(shown, shown + 50).forEach(function (e) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = e.url; appendHighlighted(a, e.title, q);
        /* Reading time on article results (search-reading-time,
           17/12/2026): every static listing shows "(N min read)";
           search results were the last surface without it. mins
           comes from the index (article entries only); the label
           literal is localised per language at build. */
        if (e.mins) {
          var rt = document.createElement("span");
          rt.className = "reading-time";
          rt.textContent = " (" +
            "{n} min de lecture".replace("{n}", e.mins) + ")";
          a.appendChild(rt);
        }
        var p = document.createElement("p");
        p.className = "search-snippet";
        appendHighlighted(p, searchSnippet(e, q), q);
        li.appendChild(a); li.appendChild(p); ul.appendChild(li);
        });
        shown = Math.min(shown + 50, hits.length);
      }
      renderBatch();
      searchResults.appendChild(ul);
      if (shown < hits.length) {
        var moreBtn = document.createElement("button");
        moreBtn.type = "button";
        moreBtn.className = "btn search-more";
        var labelMore = function () {
          moreBtn.textContent = SEARCH_STRINGS.showMore +
            " (" + (hits.length - shown) + ")";
        };
        labelMore();
        moreBtn.addEventListener("click", function () {
          renderBatch();
          if (shown >= hits.length) moreBtn.remove();
          else labelMore();
        });
        searchResults.appendChild(moreBtn);
      }
    }).catch(function () {
      searchIndexPromise = null;
      if (seq !== searchSeq) return;
      searchResults.removeAttribute("aria-busy");
      /* A failed load is not an empty result set: saying
         "no results, try another word" sends the visitor
         chasing the query when the index never arrived. */
      if (searchStatus) searchStatus.textContent = SEARCH_STRINGS.loadError;
    });
  }
  if (searchResults) {
    var q0 = "";
    try {
      var sp0 = new URLSearchParams(window.location.search);
      /* PWA share_target (manifest x12) sends title/text/url;
         text arrives as q, but a share with no text (title-only
         or url-only) landed on an empty search because only q
         was read. Fall back title, then url, and normalise the
         URL to ?q= so reload/share keep the query.
         (share-target-title-url) */
      q0 = sp0.get("q") || sp0.get("title") || sp0.get("url") || "";
      if (sp0.has("title") || sp0.has("url")) {
        sp0.delete("title"); sp0.delete("url");
        if (q0) sp0.set("q", q0);
        var s0 = sp0.toString();
        window.history.replaceState(null, "",
          window.location.pathname + (s0 ? "?" + s0 : "") +
          window.location.hash);
      }
    } catch (e) {}
    runSearch(q0.trim());
    /* bfcache restore mid-load left aria-busy=true on a frozen
       index promise: results never arrived and the box looked
       busy forever. Drop the frozen promise and re-run the
       query still in the box. */
    window.addEventListener("pageshow", function (ev) {
      if (!ev.persisted) return;
      searchIndexPromise = null;
      var q = searchInput ? searchInput.value.trim() : "";
      if (q) runSearch(q, true);
      else searchResults.removeAttribute("aria-busy");
    });
    if (searchInput) {
      var searchTimer = null;
      /* The query on screen belongs in the URL, like the updates
         filter (?topic=&month=): typing used to leave the URL
         untouched, so the results could not be shared, a reload
         lost the query, and clearing the box left the old ?q=
         behind for a reload to resurrect. replaceState on the
         same 250ms debounce as the search itself, so typing adds
         no history entries; other params (e.g. ?subscribed=1)
         and the hash are preserved, clearing removes ?q=. */
      function writeSearchUrl(q) {
        try {
          var qs = new URLSearchParams(window.location.search);
          if (q) qs.set("q", q); else qs.delete("q");
          var s = qs.toString();
          window.history.replaceState(null, "",
            window.location.pathname + (s ? "?" + s : "") +
            window.location.hash);
        } catch (e) {}
      }
      /* IME composition (pinyin/zhuyin, Telex/VNI, kana)
         fires input events for half-composed text: pausing
         mid-composition used to run a search for the
         partial string and rewrite ?q= with it. Wait for
         compositionend, then search once with the final
         text. (search-ime-composition) */
      var searchComposing = false;
      function scheduleSearch() {
        if (searchTimer) clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          var q = searchInput.value.trim();
          writeSearchUrl(q);
          runSearch(q, true);
        }, 250);
      }
      searchInput.addEventListener("compositionstart", function () {
        searchComposing = true;
        if (searchTimer) clearTimeout(searchTimer);
      });
      searchInput.addEventListener("compositionend", function () {
        searchComposing = false;
        scheduleSearch();
      });
      searchInput.addEventListener("input", function (ev) {
        if (searchComposing || (ev && ev.isComposing)) return;
        scheduleSearch();
      });
      /* Enter used to reload the whole page (focus lost, scroll
         reset) although live typing already had the results.
         Run in place; replaceState keeps the shareable ?q= URL.
         The header search forms still navigate here as before. */
      var searchForm = document.querySelector(".search-page-form");
      if (searchForm) {
        searchForm.addEventListener("submit", function (ev) {
          ev.preventDefault();
          /* Enter confirming an IME candidate must not run
             the half-composed query. (search-ime-composition) */
          if (searchComposing) return;
          if (searchTimer) clearTimeout(searchTimer);
          var q = searchInput.value.trim();
          writeSearchUrl(q);
          runSearch(q, true);
        });
      }
    }
  }

  /* ---------- updates library filters (/updates/) ---------- */
  /* Buttons carry data-filter-topic (all/invitations/solving/other);
     the month <select> and every <li> carry data-month. Filtering is
     client-side; with JS off the full list simply shows. */
  var filters = document.getElementById("updates-filters");
  if (filters) {
    var updatesList = document.getElementById("updates-list");
    var monthSel = document.getElementById("updates-month");
    var status = document.getElementById("updates-status");
    var topic = "all", month = "all";
    function applyFilters() {
      if (!updatesList) return;
      var shown = 0, total = 0;
      updatesList.querySelectorAll("li[data-topic]").forEach(function (li) {
        total += 1;
        var okTopic = topic === "all" || li.getAttribute("data-topic") === topic;
        var okMonth = month === "all" || li.getAttribute("data-month") === month;
        li.hidden = !(okTopic && okMonth);
        if (!li.hidden) shown += 1;
      });
      if (status) {
        var tpl = status.getAttribute("data-template") || "{n} / {total}";
        status.textContent = tpl.replace("{n}", shown)
                                .replace("{total}", total);
      }
    }
    function syncTopicButtons() {
      filters.querySelectorAll("[data-filter-topic]").forEach(function (b) {
        var on = b.getAttribute("data-filter-topic") === topic;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    /* Filter state belongs in the URL, like search (?q=) and the
       contact preset (?as=): without it a shared link to the
       partnership-invitations view lands on the full list and a
       reload loses the filter. replaceState, so filtering does
       not pile up history entries; other params and the hash
       (e.g. ?subscribed=1, #newsletter) are preserved. */
    function writeFilterUrl() {
      try {
        var qs = new URLSearchParams(window.location.search);
        if (topic === "all") qs.delete("topic"); else qs.set("topic", topic);
        if (month === "all") qs.delete("month"); else qs.set("month", month);
        var q = qs.toString();
        window.history.replaceState(null, "",
          window.location.pathname + (q ? "?" + q : "") +
          window.location.hash);
      } catch (e) {}
    }
    /* Restore from the URL, validated against the controls that
       actually exist: an unknown topic/month falls back to all
       instead of filtering the list to nothing. */
    try {
      var initQs = new URLSearchParams(window.location.search);
      var wantTopic = initQs.get("topic"), wantMonth = initQs.get("month");
      if (wantTopic) {
        filters.querySelectorAll("[data-filter-topic]").forEach(function (b) {
          if (b.getAttribute("data-filter-topic") === wantTopic) topic = wantTopic;
        });
      }
      if (wantMonth && monthSel) {
        for (var oi = 0; oi < monthSel.options.length; oi++) {
          if (monthSel.options[oi].value === wantMonth) {
            month = wantMonth; monthSel.value = wantMonth;
          }
        }
      }
    } catch (e) {}
    filters.querySelectorAll("[data-filter-topic]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        topic = btn.getAttribute("data-filter-topic");
        syncTopicButtons();
        applyFilters();
        writeFilterUrl();
      });
    });
    if (monthSel) monthSel.addEventListener("change", function () {
      month = monthSel.value; applyFilters(); writeFilterUrl();
    });
    syncTopicButtons();
    applyFilters();
  }

  /* ---------- reveal on scroll (visible by default; JS only animates) ----------
     academy-mobile-a-2026-12-31: content used to be hidden by the
     inline head script's .js class alone, so a slow/blocked
     site.js, a reveal taller than 20x the viewport (never 5%
     visible), or Academy content rendered after this script ran
     stayed invisible. Now site.js itself arms the hidden state
     (html.reveal-armed) only once it is ready to observe, reveals
     anything already in view before arming, uses threshold 0,
     watches for late .reveal nodes, and keeps timed failsafes. */
  function revealAll() {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }
  var revealRoot = document.documentElement;
  if (typeof IntersectionObserver !== "undefined" && revealRoot && revealRoot.classList &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0, rootMargin: "0px 0px 500px 0px" });
    var armReveal = function (el) {
      if (el.classList.contains("in")) return;
      var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (r && r.top < (window.innerHeight || 0) + 500 && r.bottom > 0) {
        el.classList.add("in");
      } else {
        io.observe(el);
      }
    };
    document.querySelectorAll(".reveal").forEach(armReveal);
    revealRoot.classList.add("reveal-armed");
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(function (records) {
        records.forEach(function (rec) {
          rec.addedNodes.forEach(function (node) {
            if (!node || node.nodeType !== 1) return;
            if (node.classList && node.classList.contains("reveal")) armReveal(node);
            if (node.querySelectorAll)
              node.querySelectorAll(".reveal").forEach(armReveal);
          });
        });
      }).observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener("load", function () { setTimeout(revealAll, 1000); });
    window.addEventListener("pageshow", function (ev) {
      if (ev.persisted) revealAll();
    });
    setTimeout(revealAll, 3500);
  } else {
    revealAll();
  }
  /* Closed <details> print as bare summaries: the FAQ,
     donate and funder answers (17 per language) never
     reached paper unless the visitor opened each one
     first. Open them for print, then restore exactly the
     ones opened here -- ones the visitor had open stay
     open. The guard keeps a second beforeprint (print
     preview re-entry) from overwriting the restore list
     with the now-all-open state. */
  var printOpenedDetails = null;
  window.addEventListener("beforeprint", function () {
    revealAll();
    if (printOpenedDetails) return;
    printOpenedDetails = [];
    document.querySelectorAll("details:not([open])")
      .forEach(function (d) { d.open = true; printOpenedDetails.push(d); });
  });
  window.addEventListener("afterprint", function () {
    if (!printOpenedDetails) return;
    printOpenedDetails.forEach(function (d) { d.open = false; });
    printOpenedDetails = null;
  });
  /* Navigating away from print preview can skip afterprint;
     a bfcache restore then kept every details forced open. */
  window.addEventListener("pageshow", function (ev) {
    if (!ev.persisted || !printOpenedDetails) return;
    printOpenedDetails.forEach(function (d) { d.open = false; });
    printOpenedDetails = null;
  });

  /* ---------- language switch keeps page state ---------- */
  /* The switch links are static bare paths, so switching
     language dropped the state the page had put in its own
     URL: a search query (?q=), the updates filter
     (?topic=&month=), the contact preset (?as=) and any
     deep-link hash (FAQ details ids are the same in all
     12 languages). Carry those four params plus the hash;
     result-state params (?sent=, ?subscribed=, ?send=)
     stay behind, or the other language would show a
     thanks/error for a form submitted in this one. Sync
     on load and again at hover/focus/click time, because
     typing and filtering rewrite the URL after load. */
  var langLinks = document.querySelectorAll("a[hreflang]");
  if (langLinks.length) {
    var langBase = [];
    langLinks.forEach(function (a) {
      langBase.push(a.getAttribute("href"));
    });
    var syncLangLinks = function () {
      var keep = new URLSearchParams();
      try {
        var cur = new URLSearchParams(window.location.search);
        ["q", "topic", "month", "as"].forEach(function (k) {
          var v = cur.get(k);
          if (v) keep.set(k, v);
        });
      } catch (e) {}
      var qs = keep.toString();
      var suffix = (qs ? "?" + qs : "") +
                   (window.location.hash || "");
      langLinks.forEach(function (a, i) {
        if (langBase[i]) a.setAttribute("href", langBase[i] + suffix);
      });
    };
    syncLangLinks();
    ["click", "auxclick", "focusin", "mouseover"].forEach(
      function (ev) {
        document.addEventListener(ev, function (e) {
          if (e.target && e.target.closest &&
              e.target.closest("a[hreflang]")) syncLangLinks();
        }, true);
      });
    window.addEventListener("hashchange", syncLangLinks);
  }

  /* ---------- 404 search prefill ---------- */
  /* The not-found page carries a search box that started
     empty, so a visitor arriving on a stale link had to
     retype the words already in the address bar. Prefill
     from the last path segment -- language prefix and
     file extension stripped, separators become spaces --
     so one press of Search runs the obvious query.
     Prefill only: no auto-submit and no guessed redirect,
     and a direct /404.html visit stays empty.
     (not-found-prefill) */
  var notFoundQ = document.getElementById("not-found-q");
  if (notFoundQ && !notFoundQ.value) {
    var nfSegs = (window.location.pathname || "")
      .split("/").filter(Boolean);
    if (nfSegs.length &&
        ["vi", "es", "fr", "id", "pt", "ar", "ur", "hi",
         "bn", "zh", "ru"].indexOf(nfSegs[0]) >= 0)
      nfSegs.shift();
    var nfSlug = nfSegs.length ? nfSegs[nfSegs.length - 1] : "";
    try { nfSlug = decodeURIComponent(nfSlug); } catch (e) {}
    nfSlug = nfSlug.replace(/\.(html?|php|aspx?)$/i, "");
    if (nfSlug && nfSlug !== "404" && nfSlug !== "index") {
      var nfWords = nfSlug.replace(/[-_+]+/g, " ")
        .replace(/\s+/g, " ").trim();
      if (nfWords) notFoundQ.value = nfWords.slice(0, 80);
    }
  }

  /* ---------- details deep links ---------- */
  /* FAQ answers are <details id="..."> and are linked directly
     (e.g. /faq/#can-my-child-be-tested-now). The id is on the
     details element itself, so fragment navigation alone lands
     on a closed summary with the answer hidden. Open the target
     on load and whenever the hash changes. */
  function openHashDetails() {
    var id = (window.location.hash || "").slice(1);
    if (!id) return;
    var el = null;
    try { el = document.getElementById(decodeURIComponent(id)); }
    catch (e) { el = document.getElementById(id); }
    if (!el) return;
    var d = el.tagName === "DETAILS" ? el
      : (el.closest ? el.closest("details") : null);
    if (d && !d.open) {
      d.open = true;
      if (el !== d && el.scrollIntoView) el.scrollIntoView();
    }
  }
  openHashDetails();
  window.addEventListener("hashchange", openHashDetails);

  /* ---------- service worker (service-worker-2026-12-20) ---------- */
  /* Manifest is standalone with a share_target, but nothing
     registered a service worker, so the installed app had no
     offline fallback. /sw.js is network-first for pages and
     cache-first for hashed assets; API/dashboard/press and
     form posts are never intercepted. updateViaCache "none"
     so a new /sw.js is always picked up from the network. */
  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(function () {});
    });
  }
})();
