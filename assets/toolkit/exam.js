/* Lead-Free Generation online examination + certificate (17/12/2026).
   Mock exam runs in the browser with a public practice bank. The official
   examination is graded on the server: questions come from
   /api/exam/start without answers, answers go to /api/exam/submit, and the
   certificate number is issued by the server and kept in the registry
   that /verify/ looks up. No child data is collected. */
(function () {
  "use strict";
  var cfgEl = document.getElementById("lfg-exam-config");
  if (!cfgEl) return;
  var CFG = JSON.parse(cfgEl.textContent);
  var T = CFG.t, LANG = CFG.lang;
  var root = document.getElementById("lfg-exam");
  var bank = null, session = null, timer = null;
  var FACULTY_NAMES = {"CHD": "Child Health & Lead Poisoning Prevention", "EDU": "Community Education & Lead-Safe Schools", "BAT": "Lead Battery Life Cycle, Safe Recycling & Occupational Safety", "WST": "Waste Management, EPR & Local Environmental Policy", "GIS": "Data, GIS & Environmental Exposure Monitoring", "RES": "Scientific Research, Writing & Evidence Communication", "NPO": "Nonprofit Leadership, Ethical Fundraising & Programme Management", "ESGF": "ESG Foundations", "SRGI": "Sustainability Reporting with GRI and ISSB", "GHG12": "Greenhouse Gas Inventory: Scope 1 and 2", "CCOI": "Carbon Credits and Offset Integrity", "CBAMX": "CBAM Compliance for Exporters", "S3VC": "Scope 3 Value Chain Carbon Accounting", "DMAT": "Double Materiality Assessment for Sustainability Reporting", "ESGD": "ESG Data Governance and Assurance Readiness", "NZTP": "Net Zero Transition Planning", "CEPR": "Circular Economy and Extended Producer Responsibility (EPR)", "SHWM": "Solid and Hazardous Waste Management", "WSWC": "Water Stewardship and Wastewater Compliance", "AQEC": "Air Quality and Industrial Emissions Control", "EMS14": "Environmental Management Systems: ISO 14001 in Practice", "PFAS": "Hazardous Chemicals, PFAS and Safer Substitution", "EIAP": "Environmental Impact Assessment (EIA) in Practice", "OHS45": "Occupational Health and Safety Management: ISO 45001 in Practice", "ENM50": "Energy Efficiency and Energy Management: ISO 50001 in Practice", "RENF": "Renewable Energy Project Foundations", "ADAPT": "Climate Adaptation and Resilience Planning", "GFIN": "Green Finance Foundations", "TNFD": "Biodiversity and Nature-Related Disclosure Foundations (TNFD)", "PLAST": "Plastics, Marine Litter and Ocean Protection", "SUP3": "Supplier Engagement for Scope 3 Reduction", "PCFL": "Product Carbon Footprint and Life Cycle Assessment (LCA)", "LEAP": "Biodiversity Assessment and TNFD LEAP in Practice", "NBSW": "Nature-Based Solutions for Climate and Water", "SOIL": "Soil Protection and Contaminated Land Management", "NVAC": "Noise and Vibration Assessment and Control", "SAFS": "Sustainable Agriculture and Food Systems", "GBEC": "Green Buildings and Embodied Carbon", "GTFD": "Green Transport and Fleet Decarbonisation", "REPC": "Renewable Energy Project Coordination", "GFBL": "Green Finance in Practice: Taxonomies, Bonds and Loans", "CRFI": "Climate Risk Scenario Analysis and Financial Impact", "SEAE": "Strategic Environmental Assessment and EIA Coordination", "IEHS": "Integrated EHS Management Systems (ISO 14001, ISO 45001 and ISO 50001)", "WTRC": "Water Risk and Watershed Coordination", "CHCC": "Chemical Safety and Regulatory Compliance Coordination", "CDIS": "Circular Design and Industrial Symbiosis", "EMLQ": "Environmental Monitoring, Sampling and Laboratory Quality Assurance", "VNLD": "Bảo vệ trẻ em Việt Nam khỏi chì — Đào tạo nhận diện nguồn chì và hành động an toàn", "LSSK": "Trường học và trường mầm non an toàn với chì", "ULAB": "An toàn thu gom, lưu trữ và vận chuyển ắc quy chì-axit đã qua sử dụng", "LPHR": "Sơn chì và cải tạo nhà an toàn với chì"}; // vn3-programmes-20261227 // vn-programme-20261227
  var FACULTY_ACCENTS = {"CHD": "#16283f", "EDU": "#1e4d3a", "BAT": "#3a3a3a", "WST": "#5a3d1e", "GIS": "#0f4c4c", "RES": "#3d2b56", "NPO": "#5c1f2e", "ESGF": "#14532d", "SRGI": "#14532d", "GHG12": "#7c2d12", "CCOI": "#7c2d12", "CBAMX": "#7c2d12", "S3VC": "#7c2d12", "DMAT": "#14532d", "ESGD": "#14532d", "NZTP": "#7c2d12", "CEPR": "#5a3d1e", "SHWM": "#5a3d1e", "WSWC": "#0f766e", "AQEC": "#0f766e", "EMS14": "#0f766e", "PFAS": "#0f766e", "EIAP": "#0f766e", "OHS45": "#3a3a3a", "ENM50": "#b45309", "RENF": "#b45309", "ADAPT": "#b45309", "GFIN": "#14532d", "TNFD": "#0f766e", "PLAST": "#5a3d1e", "SUP3": "#7c2d12", "PCFL": "#7c2d12", "LEAP": "#0f4c4c", "NBSW": "#0f766e", "SOIL": "#0f766e", "NVAC": "#0f766e", "SAFS": "#0f766e", "GBEC": "#b45309", "GTFD": "#b45309", "REPC": "#b45309", "GFBL": "#14532d", "CRFI": "#14532d", "SEAE": "#0f766e", "IEHS": "#14532d", "WTRC": "#0f766e", "CHCC": "#0f766e", "CDIS": "#5a3d1e", "EMLQ": "#0f4c4c", "VNLD": "#0f766e", "LSSK": "#1e4d3a", "ULAB": "#3a3a3a", "LPHR": "#b45309"}; // vn3-programmes-20261227 // vn-programme-20261227
  var VN_ONLY = {"VNLD": 1, "LSSK": 1, "ULAB": 1, "LPHR": 1}; // vn-only-qlang-20261229
  function syncQlang() {
    var q = document.getElementById("lfg-exam-qlang");
    if (!q) return;
    var vnOnly = !!VN_ONLY[faculty()];
    for (var i = 0; i < q.options.length; i++) {
      if (q.options[i].value !== "vi") q.options[i].disabled = vnOnly;
    }
    if (vnOnly) q.value = "vi";
  }
  function faculty() {
    var el = document.getElementById("lfg-exam-faculty");
    return el && FACULTY_NAMES[el.value] ? el.value : "CHD";
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fill(s, o) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : "{" + k + "}"; });
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function loadBank() {
    var fac = faculty();
    if (bank && bank._fac === fac) return Promise.resolve(bank);
    return fetch("/assets/toolkit/exam-practice.json").then(function (r) {
      if (!r.ok) throw new Error("bank");
      return r.json();
    }).then(function (j) {
      bank = j.faculties[fac] || j.faculties.CHD; bank._fac = fac; return bank;
    });
  }

  function pickMock() {
    // 15 questions: 1 safety + 1 other per module (12), plus 3 more.
    // A module with no safety question in the practice bank contributes
    // two ordinary questions instead of an undefined entry.
    var out = [], used = {};
    for (var m = 1; m <= 6; m++) {
      var inMod = bank.filter(function (q) { return q.module === m; });
      var safety = shuffle(inMod.filter(function (q) { return q.safety; }));
      var rest = shuffle(inMod.filter(function (q) { return !q.safety; }));
      var take = [];
      if (safety.length) take.push(safety[0]);
      take = take.concat(rest.slice(0, 2 - take.length));
      take.forEach(function (q) { used[q.id] = true; out.push(q); });
    }
    var extra = shuffle(bank.filter(function (q) { return !used[q.id]; }));
    return shuffle(out.concat(extra.slice(0, 15 - out.length))).slice(0, 15);
  }

  /* exam-ux-2026-12-31: focus management, question map, unanswered
     warning + count, autosave/restore on this device, form errors
     in the page language (12). Answers are saved to localStorage
     on every change; an unfinished attempt can be resumed after a
     reload or accidental close until its deadline. The official
     token/questions are saved too (no name, no answers key) so a
     refresh does not burn one of the limited official attempts. */
  var UX = {
    en: {"answered": "{a} of {total} answered", "unanswered_count": "{n} unanswered", "qmap": "Question map", "q_answered": "Question {n}, answered", "q_unanswered": "Question {n}, unanswered", "q_current": ", current question", "warn_title": "Unanswered questions: {n}", "warn_body": "Questions {list} have no answer yet. You can go back and answer them, or submit as is.", "review_first": "Go to first unanswered", "submit_anyway": "Submit anyway", "keep_working": "Keep working", "restore_title": "Unfinished attempt saved on this device", "restore_body": "You have an unfinished {mode} attempt: {a} of {total} answered, {time} left.", "resume": "Resume attempt", "discard": "Discard saved attempt", "restored": "Saved attempt restored. Your answers were kept on this device.", "saved": "Answers saved on this device", "start_over": "Start over", "name_required": "Please enter your full name for the certificate.", "honour_required": "Please tick the confirmation box before starting.", "login_required": "Please sign in or register free first — your certificate is kept in your learner account.", "login_link": "Sign in / register", "mock_word": "mock exam", "official_word": "Academy examination", "prev": "Previous", "next": "Next", "constituent_required": "Please enter every certificate code for this pathway.", "adult_label": "I confirm I am 18 or older. Certification is for adults only.", "adult_required": "Please tick the separate 18+ confirmation box before starting.", "adult_confirmation_required": "The server still needs your explicit 18+ confirmation. Tick the 18+ box and start again.", "learning_incomplete": "Your six module lessons are not yet recorded as complete in your learner account. Finish the lessons on the programme page, then start the examination.", "learning_missing": "Lessons not yet complete: {list}.", "foundation_required": "This level first needs a valid Foundation certificate in the same faculty ({faculty}), held in your learner account.", "foundation_required_generic": "This level first needs a valid Foundation certificate in the same faculty, held in your learner account."},
    vi: {"answered": "Đã trả lời {a}/{total} câu", "unanswered_count": "Còn {n} câu trống", "qmap": "Bản đồ câu hỏi", "q_answered": "Câu {n}, đã trả lời", "q_unanswered": "Câu {n}, chưa trả lời", "q_current": ", câu đang làm", "warn_title": "Số câu chưa trả lời: {n}", "warn_body": "Các câu {list} chưa có đáp án. Bạn có thể quay lại trả lời, hoặc nộp bài như hiện tại.", "review_first": "Đến câu trống đầu tiên", "submit_anyway": "Vẫn nộp bài", "keep_working": "Làm tiếp", "restore_title": "Bài làm dở đã lưu trên thiết bị này", "restore_body": "Bạn có bài {mode} chưa hoàn thành: đã trả lời {a}/{total} câu, còn {time}.", "resume": "Làm tiếp bài đã lưu", "discard": "Xóa bài đã lưu", "restored": "Đã khôi phục bài đã lưu. Đáp án của bạn được giữ trên thiết bị này.", "saved": "Đáp án đã lưu trên thiết bị này", "start_over": "Làm lại từ đầu", "name_required": "Hãy nhập họ và tên đầy đủ cho chứng nhận.", "honour_required": "Hãy đánh dấu ô xác nhận trước khi bắt đầu.", "login_required": "Hãy đăng nhập hoặc đăng ký miễn phí trước — chứng nhận của bạn sẽ được giữ trong tài khoản học viên.", "login_link": "Đăng nhập / đăng ký", "mock_word": "thi thử", "official_word": "thi chính thức", "prev": "Câu trước", "next": "Câu sau", "constituent_required": "Hãy nhập đủ mã chứng nhận của lộ trình này.", "adult_label": "Tôi xác nhận mình từ 18 tuổi trở lên. Chứng nhận chỉ dành cho người trưởng thành.", "adult_required": "Hãy đánh dấu ô xác nhận 18+ riêng trước khi bắt đầu.", "adult_confirmation_required": "Máy chủ vẫn cần xác nhận 18+ rõ ràng của bạn. Hãy đánh dấu ô 18+ rồi bắt đầu lại.", "learning_incomplete": "Sáu bài học module của bạn chưa được ghi nhận hoàn thành trong tài khoản học viên. Hãy học xong các bài trên trang chương trình rồi mới bắt đầu thi.", "learning_missing": "Bài chưa hoàn thành: {list}.", "foundation_required": "Cấp độ này trước hết cần chứng nhận Foundation còn hiệu lực cùng khoa ({faculty}), nằm trong tài khoản học viên của bạn.", "foundation_required_generic": "Cấp độ này trước hết cần chứng nhận Foundation còn hiệu lực cùng khoa, nằm trong tài khoản học viên của bạn."},
    zh: {"answered": "已答 {a}/{total} 题", "unanswered_count": "未答 {n} 题", "qmap": "题目地图", "q_answered": "第 {n} 题，已答", "q_unanswered": "第 {n} 题，未答", "q_current": "，当前题目", "warn_title": "未答题目：{n}", "warn_body": "第 {list} 题尚无答案。您可以返回作答，或直接提交。", "review_first": "前往第一道未答题", "submit_anyway": "仍然提交", "keep_working": "继续作答", "restore_title": "此设备上保存了未完成的作答", "restore_body": "您有一份未完成的{mode}：已答 {a}/{total} 题，剩余 {time}。", "resume": "继续作答", "discard": "删除保存的作答", "restored": "已恢复保存的作答。您的答案保存在此设备上。", "saved": "答案已保存在此设备上", "start_over": "重新开始", "name_required": "请输入证书上的全名。", "honour_required": "开始前请勾选确认框。", "login_required": "请先登录或免费注册——您的证书将保存在学员账户中。", "login_link": "登录 / 注册", "mock_word": "模拟考试", "official_word": "正式考试", "prev": "上一题", "next": "下一题", "constituent_required": "请输入此路径的全部证书编号。", "adult_label": "我确认自己已满18岁。证书仅面向成年人。", "adult_required": "开始前请勾选单独的18+确认框。", "adult_confirmation_required": "服务器仍需要您明确的18+确认。请勾选18+框后重新开始。", "learning_incomplete": "您的六个模块课程尚未在学员账户中记录为完成。请先在课程页面完成全部课程，再开始考试。", "learning_missing": "尚未完成的课程：{list}。", "foundation_required": "此级别首先需要在您的学员账户中持有同一学院（{faculty}）的有效基础证书。", "foundation_required_generic": "此级别首先需要在您的学员账户中持有同一学院的有效基础证书。"},
    hi: {"answered": "{total} में से {a} उत्तर दिए", "unanswered_count": "{n} बिना उत्तर", "qmap": "प्रश्न मानचित्र", "q_answered": "प्रश्न {n}, उत्तर दिया", "q_unanswered": "प्रश्न {n}, बिना उत्तर", "q_current": ", वर्तमान प्रश्न", "warn_title": "बिना उत्तर प्रश्न: {n}", "warn_body": "प्रश्न {list} का अभी उत्तर नहीं है। आप वापस जाकर उत्तर दे सकते हैं, या ऐसे ही जमा कर सकते हैं।", "review_first": "पहले बिना-उत्तर प्रश्न पर जाएँ", "submit_anyway": "फिर भी जमा करें", "keep_working": "जारी रखें", "restore_title": "इस डिवाइस पर अधूरा प्रयास सहेजा है", "restore_body": "आपका {mode} अधूरा है: {total} में से {a} उत्तर दिए, {time} शेष।", "resume": "प्रयास जारी रखें", "discard": "सहेजा प्रयास हटाएँ", "restored": "सहेजा प्रयास बहाल हो गया। आपके उत्तर इस डिवाइस पर रखे थे।", "saved": "उत्तर इस डिवाइस पर सहेजे गए", "start_over": "फिर से शुरू करें", "name_required": "प्रमाणपत्र के लिए अपना पूरा नाम लिखें।", "honour_required": "शुरू करने से पहले पुष्टि बॉक्स पर टिक करें।", "login_required": "पहले लॉग इन करें या मुफ़्त पंजीकरण करें — आपका प्रमाणपत्र शिक्षार्थी खाते में रखा जाएगा।", "login_link": "लॉग इन / पंजीकरण", "mock_word": "अभ्यास परीक्षा", "official_word": "आधिकारिक परीक्षा", "prev": "पिछला", "next": "अगला", "constituent_required": "इस पथ के सभी प्रमाणपत्र कोड लिखें।", "adult_label": "मैं पुष्टि करता/करती हूँ कि मेरी आयु 18 वर्ष या अधिक है। प्रमाणन केवल वयस्कों के लिए है।", "adult_required": "शुरू करने से पहले अलग 18+ पुष्टि बॉक्स पर टिक करें।", "adult_confirmation_required": "सर्वर को अभी भी आपकी स्पष्ट 18+ पुष्टि चाहिए। 18+ बॉक्स पर टिक करके फिर शुरू करें।", "learning_incomplete": "आपके छह मॉड्यूल पाठ शिक्षार्थी खाते में पूर्ण दर्ज नहीं हैं। कार्यक्रम पृष्ठ पर पाठ पूरे करें, फिर परीक्षा शुरू करें।", "learning_missing": "अधूरे पाठ: {list}।", "foundation_required": "इस स्तर के लिए पहले आपके शिक्षार्थी खाते में उसी संकाय ({faculty}) का वैध फ़ाउंडेशन प्रमाणपत्र चाहिए।", "foundation_required_generic": "इस स्तर के लिए पहले आपके शिक्षार्थी खाते में उसी संकाय का वैध फ़ाउंडेशन प्रमाणपत्र चाहिए।"},
    es: {"answered": "{a} de {total} respondidas", "unanswered_count": "{n} sin responder", "qmap": "Mapa de preguntas", "q_answered": "Pregunta {n}, respondida", "q_unanswered": "Pregunta {n}, sin responder", "q_current": ", pregunta actual", "warn_title": "Preguntas sin responder: {n}", "warn_body": "Las preguntas {list} aún no tienen respuesta. Puede volver y responderlas, o enviar así.", "review_first": "Ir a la primera sin responder", "submit_anyway": "Enviar de todos modos", "keep_working": "Seguir trabajando", "restore_title": "Intento sin terminar guardado en este dispositivo", "restore_body": "Tiene un intento de {mode} sin terminar: {a} de {total} respondidas, quedan {time}.", "resume": "Continuar el intento", "discard": "Descartar el intento guardado", "restored": "Intento guardado restaurado. Sus respuestas se guardaron en este dispositivo.", "saved": "Respuestas guardadas en este dispositivo", "start_over": "Empezar de nuevo", "name_required": "Escriba su nombre completo para el certificado.", "honour_required": "Marque la casilla de confirmación antes de empezar.", "login_required": "Inicie sesión o regístrese gratis primero: su certificado se guardará en su cuenta de estudiante.", "login_link": "Iniciar sesión / registrarse", "mock_word": "examen de práctica", "official_word": "examen oficial", "prev": "Anterior", "next": "Siguiente", "constituent_required": "Escriba todos los códigos de certificado de esta ruta.", "adult_label": "Confirmo que tengo 18 años o más. La certificación es solo para adultos.", "adult_required": "Marque la casilla separada de confirmación 18+ antes de empezar.", "adult_confirmation_required": "El servidor aún necesita su confirmación explícita 18+. Marque la casilla 18+ y empiece de nuevo.", "learning_incomplete": "Sus seis lecciones de módulo aún no constan como completadas en su cuenta de estudiante. Termine las lecciones en la página del programa y luego empiece el examen.", "learning_missing": "Lecciones aún sin completar: {list}.", "foundation_required": "Este nivel necesita primero un certificado Foundation válido de la misma facultad ({faculty}), guardado en su cuenta de estudiante.", "foundation_required_generic": "Este nivel necesita primero un certificado Foundation válido de la misma facultad, guardado en su cuenta de estudiante."},
    fr: {"answered": "{a} réponses sur {total}", "unanswered_count": "{n} sans réponse", "qmap": "Carte des questions", "q_answered": "Question {n}, répondue", "q_unanswered": "Question {n}, sans réponse", "q_current": ", question actuelle", "warn_title": "Questions sans réponse : {n}", "warn_body": "Les questions {list} n'ont pas encore de réponse. Vous pouvez y revenir, ou envoyer tel quel.", "review_first": "Aller à la première sans réponse", "submit_anyway": "Envoyer quand même", "keep_working": "Continuer", "restore_title": "Tentative inachevée enregistrée sur cet appareil", "restore_body": "Vous avez une tentative de {mode} inachevée : {a} réponses sur {total}, il reste {time}.", "resume": "Reprendre la tentative", "discard": "Supprimer la tentative enregistrée", "restored": "Tentative enregistrée restaurée. Vos réponses étaient conservées sur cet appareil.", "saved": "Réponses enregistrées sur cet appareil", "start_over": "Recommencer", "name_required": "Saisissez votre nom complet pour le certificat.", "honour_required": "Cochez la case de confirmation avant de commencer.", "login_required": "Connectez-vous ou inscrivez-vous gratuitement d'abord : votre certificat sera conservé dans votre compte apprenant.", "login_link": "Se connecter / s'inscrire", "mock_word": "examen blanc", "official_word": "examen officiel", "prev": "Précédente", "next": "Suivante", "constituent_required": "Saisissez tous les numéros de certificat de ce parcours.", "adult_label": "Je confirme avoir 18 ans ou plus. La certification est réservée aux adultes.", "adult_required": "Cochez la case de confirmation 18+ séparée avant de commencer.", "adult_confirmation_required": "Le serveur a encore besoin de votre confirmation 18+ explicite. Cochez la case 18+ et recommencez.", "learning_incomplete": "Vos six leçons de module ne sont pas encore enregistrées comme terminées dans votre compte apprenant. Terminez les leçons sur la page du programme, puis commencez l'examen.", "learning_missing": "Leçons pas encore terminées : {list}.", "foundation_required": "Ce niveau exige d'abord un certificat Foundation valide de la même faculté ({faculty}), conservé dans votre compte apprenant.", "foundation_required_generic": "Ce niveau exige d'abord un certificat Foundation valide de la même faculté, conservé dans votre compte apprenant."},
    ar: {"answered": "أُجيب عن {a} من {total}", "unanswered_count": "{n} دون إجابة", "qmap": "خريطة الأسئلة", "q_answered": "السؤال {n}، تمت الإجابة", "q_unanswered": "السؤال {n}، دون إجابة", "q_current": "، السؤال الحالي", "warn_title": "أسئلة دون إجابة: {n}", "warn_body": "الأسئلة {list} ليس لها إجابة بعد. يمكنك العودة والإجابة، أو الإرسال كما هو.", "review_first": "اذهب إلى أول سؤال دون إجابة", "submit_anyway": "أرسل على أي حال", "keep_working": "متابعة العمل", "restore_title": "محاولة غير منتهية محفوظة على هذا الجهاز", "restore_body": "لديك محاولة {mode} غير منتهية: أُجيب عن {a} من {total}، ويتبقى {time}.", "resume": "استئناف المحاولة", "discard": "حذف المحاولة المحفوظة", "restored": "تمت استعادة المحاولة المحفوظة. حُفظت إجاباتك على هذا الجهاز.", "saved": "حُفظت الإجابات على هذا الجهاز", "start_over": "البدء من جديد", "name_required": "أدخل اسمك الكامل للشهادة.", "honour_required": "ضع علامة في مربع التأكيد قبل البدء.", "login_required": "سجّل الدخول أو أنشئ حسابًا مجانيًا أولًا — ستُحفظ شهادتك في حساب المتعلم.", "login_link": "تسجيل الدخول / إنشاء حساب", "mock_word": "الاختبار التجريبي", "official_word": "الاختبار الرسمي", "prev": "السابق", "next": "التالي", "constituent_required": "أدخل جميع أرقام شهادات هذا المسار.", "adult_label": "أؤكد أن عمري 18 سنة أو أكثر. الشهادة للبالغين فقط.", "adult_required": "ضع علامة في مربع تأكيد 18+ المنفصل قبل البدء.", "adult_confirmation_required": "لا يزال الخادم يحتاج إلى تأكيدك الصريح 18+. ضع علامة في مربع 18+ وابدأ من جديد.", "learning_incomplete": "لم تُسجَّل دروس الوحدات الست بعد كمكتملة في حساب المتعلم. أكمل الدروس في صفحة البرنامج، ثم ابدأ الاختبار.", "learning_missing": "الدروس غير المكتملة بعد: {list}.", "foundation_required": "يتطلب هذا المستوى أولًا شهادة Foundation صالحة من الكلية نفسها ({faculty}) محفوظة في حساب المتعلم.", "foundation_required_generic": "يتطلب هذا المستوى أولًا شهادة Foundation صالحة من الكلية نفسها محفوظة في حساب المتعلم."},
    bn: {"answered": "{total}টির মধ্যে {a}টির উত্তর দেওয়া হয়েছে", "unanswered_count": "{n}টি উত্তরহীন", "qmap": "প্রশ্নের মানচিত্র", "q_answered": "প্রশ্ন {n}, উত্তর দেওয়া হয়েছে", "q_unanswered": "প্রশ্ন {n}, উত্তর দেওয়া হয়নি", "q_current": ", বর্তমান প্রশ্ন", "warn_title": "উত্তরহীন প্রশ্ন: {n}", "warn_body": "{list} নম্বর প্রশ্নের এখনো উত্তর নেই। ফিরে গিয়ে উত্তর দিতে পারেন, অথবা এভাবেই জমা দিতে পারেন।", "review_first": "প্রথম উত্তরহীন প্রশ্নে যান", "submit_anyway": "তবুও জমা দিন", "keep_working": "কাজ চালিয়ে যান", "restore_title": "এই ডিভাইসে অসমাপ্ত প্রচেষ্টা সংরক্ষিত আছে", "restore_body": "আপনার {mode} অসমাপ্ত আছে: {total}টির মধ্যে {a}টির উত্তর দেওয়া, বাকি {time}।", "resume": "প্রচেষ্টা চালিয়ে যান", "discard": "সংরক্ষিত প্রচেষ্টা মুছুন", "restored": "সংরক্ষিত প্রচেষ্টা ফিরিয়ে আনা হয়েছে। আপনার উত্তর এই ডিভাইসে রাখা ছিল।", "saved": "উত্তর এই ডিভাইসে সংরক্ষিত", "start_over": "আবার শুরু করুন", "name_required": "সনদের জন্য আপনার পুরো নাম লিখুন।", "honour_required": "শুরু করার আগে নিশ্চিতকরণ বাক্সে টিক দিন।", "login_required": "আগে লগ ইন করুন বা বিনামূল্যে নিবন্ধন করুন — আপনার সনদ শিক্ষার্থী অ্যাকাউন্টে রাখা হবে।", "login_link": "লগ ইন / নিবন্ধন", "mock_word": "অনুশীলন পরীক্ষা", "official_word": "আনুষ্ঠানিক পরীক্ষা", "prev": "আগেরটি", "next": "পরেরটি", "constituent_required": "এই পথের সব সনদ কোড লিখুন।", "adult_label": "আমি নিশ্চিত করছি আমার বয়স 18 বছর বা তার বেশি। সনদ শুধু প্রাপ্তবয়স্কদের জন্য।", "adult_required": "শুরু করার আগে আলাদা 18+ নিশ্চিতকরণ বাক্সে টিক দিন।", "adult_confirmation_required": "সার্ভারের এখনো আপনার স্পষ্ট 18+ নিশ্চিতকরণ দরকার। 18+ বাক্সে টিক দিয়ে আবার শুরু করুন।", "learning_incomplete": "আপনার ছয়টি মডিউল পাঠ শিক্ষার্থী অ্যাকাউন্টে সম্পূর্ণ হিসেবে নথিভুক্ত হয়নি। প্রোগ্রাম পৃষ্ঠায় পাঠ শেষ করে তারপর পরীক্ষা শুরু করুন।", "learning_missing": "এখনো অসমাপ্ত পাঠ: {list}।", "foundation_required": "এই স্তরের জন্য আগে আপনার শিক্ষার্থী অ্যাকাউন্টে একই অনুষদের ({faculty}) বৈধ Foundation সনদ দরকার।", "foundation_required_generic": "এই স্তরের জন্য আগে আপনার শিক্ষার্থী অ্যাকাউন্টে একই অনুষদের বৈধ Foundation সনদ দরকার।"},
    pt: {"answered": "{a} de {total} respondidas", "unanswered_count": "{n} sem resposta", "qmap": "Mapa de perguntas", "q_answered": "Pergunta {n}, respondida", "q_unanswered": "Pergunta {n}, sem resposta", "q_current": ", pergunta atual", "warn_title": "Perguntas sem resposta: {n}", "warn_body": "As perguntas {list} ainda não têm resposta. Pode voltar e responder, ou enviar assim.", "review_first": "Ir para a primeira sem resposta", "submit_anyway": "Enviar mesmo assim", "keep_working": "Continuar", "restore_title": "Tentativa inacabada guardada neste dispositivo", "restore_body": "Tem uma tentativa de {mode} inacabada: {a} de {total} respondidas, restam {time}.", "resume": "Retomar a tentativa", "discard": "Descartar a tentativa guardada", "restored": "Tentativa guardada restaurada. As suas respostas estavam neste dispositivo.", "saved": "Respostas guardadas neste dispositivo", "start_over": "Começar de novo", "name_required": "Escreva o seu nome completo para o certificado.", "honour_required": "Assinale a caixa de confirmação antes de começar.", "login_required": "Inicie sessão ou registe-se gratuitamente primeiro — o seu certificado fica na sua conta de aluno.", "login_link": "Iniciar sessão / registar-se", "mock_word": "exame de prática", "official_word": "exame oficial", "prev": "Anterior", "next": "Seguinte", "constituent_required": "Escreva todos os códigos de certificado deste percurso.", "adult_label": "Confirmo que tenho 18 anos ou mais. A certificação é só para adultos.", "adult_required": "Assinale a caixa separada de confirmação 18+ antes de começar.", "adult_confirmation_required": "O servidor ainda precisa da sua confirmação explícita 18+. Assinale a caixa 18+ e comece de novo.", "learning_incomplete": "As suas seis lições de módulo ainda não estão registadas como concluídas na sua conta de aluno. Termine as lições na página do programa e depois comece o exame.", "learning_missing": "Lições ainda por concluir: {list}.", "foundation_required": "Este nível precisa primeiro de um certificado Foundation válido da mesma faculdade ({faculty}), guardado na sua conta de aluno.", "foundation_required_generic": "Este nível precisa primeiro de um certificado Foundation válido da mesma faculdade, guardado na sua conta de aluno."},
    ru: {"answered": "Отвечено: {a} из {total}", "unanswered_count": "Без ответа: {n}", "qmap": "Карта вопросов", "q_answered": "Вопрос {n}, отвечен", "q_unanswered": "Вопрос {n}, без ответа", "q_current": ", текущий вопрос", "warn_title": "Вопросов без ответа: {n}", "warn_body": "На вопросы {list} пока нет ответа. Можно вернуться и ответить или отправить как есть.", "review_first": "К первому вопросу без ответа", "submit_anyway": "Отправить всё равно", "keep_working": "Продолжить", "restore_title": "Незавершённая попытка сохранена на этом устройстве", "restore_body": "У вас есть незавершённая попытка ({mode}): отвечено {a} из {total}, осталось {time}.", "resume": "Продолжить попытку", "discard": "Удалить сохранённую попытку", "restored": "Сохранённая попытка восстановлена. Ответы хранились на этом устройстве.", "saved": "Ответы сохранены на этом устройстве", "start_over": "Начать сначала", "name_required": "Введите полное имя для сертификата.", "honour_required": "Отметьте поле подтверждения перед началом.", "login_required": "Сначала войдите или зарегистрируйтесь бесплатно — сертификат будет храниться в вашем учебном аккаунте.", "login_link": "Войти / зарегистрироваться", "mock_word": "пробный экзамен", "official_word": "официальный экзамен", "prev": "Назад", "next": "Далее", "constituent_required": "Введите все номера сертификатов этого маршрута.", "adult_label": "Подтверждаю, что мне 18 лет или больше. Сертификация только для взрослых.", "adult_required": "Отметьте отдельное поле подтверждения 18+ перед началом.", "adult_confirmation_required": "Серверу всё ещё нужно ваше явное подтверждение 18+. Отметьте поле 18+ и начните снова.", "learning_incomplete": "Ваши шесть модульных уроков ещё не отмечены завершёнными в учебном аккаунте. Завершите уроки на странице программы, затем начинайте экзамен.", "learning_missing": "Ещё не завершены уроки: {list}.", "foundation_required": "Для этого уровня сначала нужен действующий сертификат Foundation того же факультета ({faculty}) в вашем учебном аккаунте.", "foundation_required_generic": "Для этого уровня сначала нужен действующий сертификат Foundation того же факультета в вашем учебном аккаунте."},
    ur: {"answered": "{total} میں سے {a} کے جواب دیے گئے", "unanswered_count": "{n} بغیر جواب", "qmap": "سوالات کا نقشہ", "q_answered": "سوال {n}، جواب دیا گیا", "q_unanswered": "سوال {n}، بغیر جواب", "q_current": "، موجودہ سوال", "warn_title": "بغیر جواب سوالات: {n}", "warn_body": "سوالات {list} کا ابھی جواب نہیں ہے۔ آپ واپس جا کر جواب دے سکتے ہیں، یا ایسے ہی جمع کر سکتے ہیں۔", "review_first": "پہلے بغیر جواب سوال پر جائیں", "submit_anyway": "پھر بھی جمع کریں", "keep_working": "جاری رکھیں", "restore_title": "اس ڈیوائس پر نامکمل کوشش محفوظ ہے", "restore_body": "آپ کی {mode} نامکمل ہے: {total} میں سے {a} کے جواب دیے گئے، {time} باقی ہے۔", "resume": "کوشش جاری رکھیں", "discard": "محفوظ کوشش حذف کریں", "restored": "محفوظ کوشش بحال ہو گئی۔ آپ کے جوابات اس ڈیوائس پر رکھے تھے۔", "saved": "جوابات اس ڈیوائس پر محفوظ ہیں", "start_over": "دوبارہ شروع کریں", "name_required": "سرٹیفکیٹ کے لیے اپنا پورا نام لکھیں۔", "honour_required": "شروع کرنے سے پہلے تصدیقی خانے پر نشان لگائیں۔", "login_required": "پہلے لاگ ان کریں یا مفت رجسٹر کریں — آپ کا سرٹیفکیٹ طالب علم اکاؤنٹ میں رکھا جائے گا۔", "login_link": "لاگ ان / رجسٹر", "mock_word": "مشقی امتحان", "official_word": "سرکاری امتحان", "prev": "پچھلا", "next": "اگلا", "constituent_required": "اس راستے کے تمام سرٹیفکیٹ کوڈ لکھیں۔", "adult_label": "میں تصدیق کرتا/کرتی ہوں کہ میری عمر 18 سال یا زیادہ ہے۔ سرٹیفکیٹ صرف بالغوں کے لیے ہے۔", "adult_required": "شروع کرنے سے پہلے الگ 18+ تصدیقی خانے پر نشان لگائیں۔", "adult_confirmation_required": "سرور کو اب بھی آپ کی واضح 18+ تصدیق درکار ہے۔ 18+ خانے پر نشان لگا کر دوبارہ شروع کریں۔", "learning_incomplete": "آپ کے چھ ماڈیول اسباق طالب علم اکاؤنٹ میں مکمل درج نہیں ہیں۔ پروگرام صفحے پر اسباق مکمل کریں، پھر امتحان شروع کریں۔", "learning_missing": "نامکمل اسباق: {list}۔", "foundation_required": "اس درجے کے لیے پہلے آپ کے طالب علم اکاؤنٹ میں اسی فیکلٹی ({faculty}) کا درست Foundation سرٹیفکیٹ درکار ہے۔", "foundation_required_generic": "اس درجے کے لیے پہلے آپ کے طالب علم اکاؤنٹ میں اسی فیکلٹی کا درست Foundation سرٹیفکیٹ درکار ہے۔"},
    id: {"answered": "{a} dari {total} terjawab", "unanswered_count": "{n} belum dijawab", "qmap": "Peta soal", "q_answered": "Soal {n}, terjawab", "q_unanswered": "Soal {n}, belum dijawab", "q_current": ", soal saat ini", "warn_title": "Soal belum dijawab: {n}", "warn_body": "Soal {list} belum ada jawabannya. Anda dapat kembali dan menjawab, atau mengirim apa adanya.", "review_first": "Ke soal pertama yang kosong", "submit_anyway": "Tetap kirim", "keep_working": "Lanjutkan", "restore_title": "Percobaan belum selesai tersimpan di perangkat ini", "restore_body": "Anda memiliki {mode} yang belum selesai: {a} dari {total} terjawab, tersisa {time}.", "resume": "Lanjutkan percobaan", "discard": "Hapus percobaan tersimpan", "restored": "Percobaan tersimpan dipulihkan. Jawaban Anda tersimpan di perangkat ini.", "saved": "Jawaban tersimpan di perangkat ini", "start_over": "Mulai ulang", "name_required": "Masukkan nama lengkap Anda untuk sertifikat.", "honour_required": "Centang kotak konfirmasi sebelum mulai.", "login_required": "Masuk atau daftar gratis terlebih dahulu — sertifikat Anda disimpan di akun pelajar.", "login_link": "Masuk / daftar", "mock_word": "ujian latihan", "official_word": "ujian resmi", "prev": "Sebelumnya", "next": "Berikutnya", "constituent_required": "Masukkan semua kode sertifikat jalur ini.", "adult_label": "Saya mengonfirmasi berusia 18 tahun atau lebih. Sertifikasi hanya untuk orang dewasa.", "adult_required": "Centang kotak konfirmasi 18+ yang terpisah sebelum mulai.", "adult_confirmation_required": "Server masih memerlukan konfirmasi 18+ eksplisit Anda. Centang kotak 18+ dan mulai lagi.", "learning_incomplete": "Enam pelajaran modul Anda belum tercatat selesai di akun pelajar. Selesaikan pelajaran di halaman program, lalu mulai ujian.", "learning_missing": "Pelajaran yang belum selesai: {list}.", "foundation_required": "Jenjang ini terlebih dahulu memerlukan sertifikat Foundation yang valid dari fakultas yang sama ({faculty}), tersimpan di akun pelajar Anda.", "foundation_required_generic": "Jenjang ini terlebih dahulu memerlukan sertifikat Foundation yang valid dari fakultas yang sama, tersimpan di akun pelajar Anda."}
  };
  var X = UX[LANG] || UX.en;
  function x(key, vars) { return fill(X[key] || UX.en[key] || key, vars || {}); }
  var SAVE_KEY = "lfg-exam-save-v1";
  function saveSession() {
    if (!session) return;
    try {
      var data = {
        v: 1, mode: session.mode, faculty: session.faculty,
        qlang: session.qlang, idx: session.idx,
        answers: session.answers, deadline: session.deadline
      };
      if (session.mode === "official") {
        data.token = session.token; data.qs = session.qs;
      } else {
        data.qids = session.qs.map(function (q) {
          return { id: q.id, order: q._order };
        });
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) { /* storage unavailable: attempt continues in memory */ }
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  }
  function readSave() {
    try {
      var data = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (!data || data.v !== 1 || !data.deadline) return null;
      if (data.deadline <= Date.now()) { clearSave(); return null; }
      var total = data.mode === "official"
        ? (data.qs || []).length : (data.qids || []).length;
      if (!total) { clearSave(); return null; }
      data._total = total;
      return data;
    } catch (e) { return null; }
  }
  function answeredCount(s) {
    return s.qs.filter(function (q) {
      return s.answers[q.id] != null;
    }).length;
  }
  function unansweredIdx(s) {
    var out = [];
    s.qs.forEach(function (q, i) {
      if (s.answers[q.id] == null) out.push(i);
    });
    return out;
  }
  function fmtLeft(ms) {
    var left = Math.max(0, ms);
    return Math.floor(left / 60000) + ":" +
      ("0" + Math.floor(left % 60000 / 1000)).slice(-2);
  }
  function statusText(s) {
    var a = answeredCount(s), n = s.qs.length - a;
    return x("answered", { a: a, total: s.qs.length }) +
      (n ? " · " + x("unanswered_count", { n: n }) : "");
  }
  function qmapHtml(s) {
    var html = "<nav aria-label='" + esc(X.qmap) +
      "'><ol class='lfg-qmap'>";
    s.qs.forEach(function (q, i) {
      var done = s.answers[q.id] != null;
      var label = x(done ? "q_answered" : "q_unanswered", { n: i + 1 }) +
        (i === s.idx ? X.q_current : "");
      html += "<li><button type='button' data-qmap='" + i + "'" +
        " class='" + (done ? "is-answered" : "") +
        (i === s.idx ? " is-current" : "") + "'" +
        " aria-label='" + esc(label) + "'>" + (i + 1) + "</button></li>";
    });
    return html + "</ol></nav>";
  }
  /* mobile-anchor-2026-12-31 (group C): focus() alone parks the
     quiz under the sticky header (header.nav) or behind the fixed
     bottom nav on phones, and the question map/status scrolls away.
     Measure both bars, set scroll margins from their real heights,
     scroll the quiz top into the clear band, then focus with
     preventScroll so the browser does not undo the anchor. The nav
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
  function focusQuestion() {
    /* Anchor the quiz top (meta/status/question map stay in view),
       focus the question itself. */
    anchorTo(root, document.getElementById("lfg-q-legend"));
  }
  function showFormError(field, msg) {
    var form = document.getElementById("lfg-exam-form");
    var err = document.getElementById("lfg-exam-form-error");
    if (!err && form) {
      err = document.createElement("p");
      err.id = "lfg-exam-form-error";
      err.className = "lfg-exam-form-error";
      err.setAttribute("role", "alert");
      form.appendChild(err);
    }
    if (err) err.textContent = msg;
    if (field) {
      field.setAttribute("aria-invalid", "true");
      if (err) field.setAttribute("aria-describedby", err.id);
      anchorTo(field, field);
    }
  }
  function clearFormError(field) {
    var err = document.getElementById("lfg-exam-form-error");
    if (err) err.textContent = "";
    if (field) {
      field.removeAttribute("aria-invalid");
      field.removeAttribute("aria-describedby");
    }
  }

  /* adult-gate-2026-12-31: certification is adults-only. A separate
     18+ checkbox (injected before the honour declaration when the
     page form does not carry one) is required before the official
     examination; adult:true is sent to the server, which records
     the confirmation against the account. Server gate errors
     (adult_confirmation_required / learning_incomplete /
     foundation_required) are shown in the page language (12). */
  function ensureAdultCheckbox() {
    var existing = document.getElementById("lfg-exam-adult");
    if (existing) return existing;
    var form = document.getElementById("lfg-exam-form");
    var honourEl = document.getElementById("lfg-exam-honour");
    if (!form || !honourEl) return null;
    var p = document.createElement("p");
    var label = document.createElement("label");
    label.className = "lfg-check-row";
    var box = document.createElement("input");
    box.type = "checkbox";
    box.id = "lfg-exam-adult";
    box.name = "adult";
    box.value = "true";
    box.setAttribute("type", "checkbox");
    box.setAttribute("name", "adult");
    box.setAttribute("value", "true");
    label.appendChild(box);
    label.appendChild(document.createTextNode(" " + X.adult_label));
    p.appendChild(label);
    var honourP = honourEl;
    while (honourP && honourP.parentNode !== form)
      honourP = honourP.parentNode;
    if (honourP) form.insertBefore(p, honourP);
    else form.appendChild(p);
    box.addEventListener("change", function () { clearFormError(box); });
    return box;
  }
  function gateErrorText(j) {
    if (!j || !j.error) return null;
    if (j.error === "adult_confirmation_required" ||
        j.error === "adult_required")
      return X.adult_confirmation_required;
    if (j.error === "learning_incomplete") {
      var msg = X.learning_incomplete;
      if (j.missing && j.missing.length)
        msg += " " + x("learning_missing", {
          list: j.missing.map(function (n) { return n + 1; }).join(", ")
        });
      return msg;
    }
    if (j.error === "foundation_required")
      return j.faculty
        ? x("foundation_required", { faculty: j.faculty })
        : X.foundation_required_generic;
    return null;
  }
  function showGateError(j) {
    var msg = gateErrorText(j);
    if (!msg) return false;
    root.innerHTML = "<p role='alert' tabindex='-1' " +
      "id='lfg-exam-gate-error'>" + esc(msg) + "</p>";
    if (j.error === "adult_confirmation_required" ||
        j.error === "adult_required") {
      var box = ensureAdultCheckbox();
      if (box) {
        box.setAttribute("aria-invalid", "true");
        anchorTo(box, box);
        return true;
      }
    }
    var el = document.getElementById("lfg-exam-gate-error");
    if (el) anchorTo(el, el);
    return true;
  }

  function startMock() { // vnld-check-20261231
    syncQlang();
    var nameEl = document.getElementById("lfg-exam-name");
    var honourEl = document.getElementById("lfg-exam-honour");
    if (!nameEl || !nameEl.value.trim()) { showFormError(nameEl, X.name_required); return; }
    if (!honourEl || !honourEl.checked) { showFormError(honourEl, X.honour_required); return; }
    clearFormError(nameEl); clearFormError(honourEl);
    var qlangEl = document.getElementById("lfg-exam-qlang");
    loadBank().then(function () {
      session = {
        mode: "mock", qs: pickMock(), idx: 0, answers: {},
        faculty: faculty(), qlang: qlangEl.value,
        deadline: Date.now() + 15 * 60000
      };
      session.qs.forEach(function (q) { q._order = shuffle([0, 1, 2, 3]); });
      saveSession();
      renderQ(true);
      clearInterval(timer);
      timer = setInterval(tick, 1000); tick();
    }).catch(function (err) {
      if (typeof console !== "undefined") console.error(err);
      root.innerHTML = "<p role='alert'>" + esc(T.server_error) + "</p>";
    });
  }

  function startOfficial() {
    syncQlang();
    var nameEl = document.getElementById("lfg-exam-name");
    var honourEl = document.getElementById("lfg-exam-honour");
    var adultEl = ensureAdultCheckbox();
    var qlangEl = document.getElementById("lfg-exam-qlang");
    if (!nameEl.value.trim()) { showFormError(nameEl, X.name_required); return; }
    if (!adultEl || !adultEl.checked) {
      showFormError(adultEl, X.adult_required); return;
    }
    if (!honourEl.checked) { showFormError(honourEl, X.honour_required); return; }
    clearFormError(nameEl); clearFormError(honourEl); clearFormError(adultEl);
    root.innerHTML = "<p role='status'>…</p>";
    fetch("/api/exam/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: nameEl.value.trim(), qlang: qlangEl.value, honour: true,
        adult: true, faculty: faculty()
      })
    }).then(function (r) {
      return r.json().then(function (j) {
        if (r.status === 401 && j.error === "login_required") {
          var pfx = LANG === "en" ? "" : "/" + LANG;
          root.innerHTML = "<p role='alert'>" + esc(X.login_required) +
            " <a href='" + pfx + "/academy/dashboard/'>" +
            esc(X.login_link) + "</a></p>";
          throw new Error("login_required");
        }
        if (!r.ok) {
          if (showGateError(j)) throw new Error("gate_error");
          throw new Error("start");
        }
        return j;
      });
    }).then(function (j) {
      session = {
        mode: "official", token: j.token, qs: j.questions, idx: 0,
        answers: {}, faculty: faculty(), qlang: qlangEl.value,
        deadline: j.deadline
      };
      saveSession();
      renderQ(true);
      clearInterval(timer);
      timer = setInterval(tick, 1000); tick();
    }).catch(function (err) {
      if (err && (err.message === "login_required" ||
                  err.message === "gate_error")) return;
      root.innerHTML = "<p role='alert'>" + esc(T.server_error) + "</p>";
    });
  }

  function tick() {
    var el = document.getElementById("lfg-exam-timer");
    if (!el || !session) return;
    var left = Math.max(0, session.deadline - Date.now());
    el.textContent = T.time_left + ": " + fmtLeft(left);
    /* After a failed submit the attempt stays open for a manual
       retry even past the deadline; do not auto-submit in a loop. */
    if (left <= 0 && !session.submitFailed) {
      clearInterval(timer); doFinish();
    }
  }

  function renderQ(focusIt, notice) {
    var q = session.qs[session.idx];
    var text, options;
    if (session.mode === "official") {
      text = q.q; options = q.options;
    } else {
      var body = q[session.qlang] || q.en;
      text = body.q;
      options = q._order.map(function (oi) { return body.options[oi]; });
    }
    var html = "";
    if (notice) html += "<p role='status'>" + esc(notice) + "</p>";
    html += "<p class='lfg-exam-meta'><span>" +
      esc(fill(T.question_of, { n: session.idx + 1, total: session.qs.length })) +
      "</span> · <span id='lfg-exam-timer' role='timer'></span> · <span>" +
      esc(T.module_check) + " " + q.module + "</span></p>";
    html += "<p class='lfg-exam-status' id='lfg-exam-status'>" +
      esc(statusText(session)) + "</p>";
    html += qmapHtml(session);
    html += "<fieldset class='lfg-exam-q'><legend id='lfg-q-legend' tabindex='-1'>" +
      esc(text) + "</legend>";
    options.forEach(function (opt, di) {
      var value = session.mode === "official" ? di : q._order[di];
      var checked = session.answers[q.id] === value ? " checked" : "";
      html += "<label class='lfg-exam-opt'><input type='radio' name='lfg-q' value='" + value + "'" + checked + "> " +
        esc(opt) + "</label>";
    });
    html += "</fieldset><p class='lfg-exam-nav'>";
    if (session.idx > 0) html += "<button type='button' id='lfg-prev'>" + esc(T.previous) + "</button> ";
    if (session.idx < session.qs.length - 1)
      html += "<button type='button' id='lfg-next'>" + esc(T.next) + "</button> ";
    html += "<button type='button' id='lfg-submit'>" + esc(T.submit) + "</button> ";
    if (session.mode === "mock")
      html += "<button type='button' id='lfg-start-over'>" + esc(X.start_over) + "</button>";
    html += "</p><p class='lfg-exam-saved' id='lfg-exam-saved'>" +
      esc(X.saved) + "</p><div id='lfg-exam-warn'></div>";
    root.innerHTML = html;
    root.querySelectorAll("input[name='lfg-q']").forEach(function (r) {
      r.addEventListener("change", function () {
        session.answers[q.id] = Number(r.value);
        saveSession();
        var st = document.getElementById("lfg-exam-status");
        if (st) st.textContent = statusText(session);
        var btn = root.querySelector("[data-qmap='" + session.idx + "']");
        if (btn) {
          btn.classList.add("is-answered");
          btn.setAttribute("aria-label",
            x("q_answered", { n: session.idx + 1 }) + X.q_current);
        }
      });
    });
    root.querySelectorAll("[data-qmap]").forEach(function (b) {
      b.addEventListener("click", function () {
        session.idx = Number(b.getAttribute("data-qmap"));
        saveSession();
        renderQ(true); tick();
      });
    });
    var prev = document.getElementById("lfg-prev"), next = document.getElementById("lfg-next");
    if (prev) prev.addEventListener("click", function () { session.idx--; saveSession(); renderQ(true); tick(); });
    if (next) next.addEventListener("click", function () { session.idx++; saveSession(); renderQ(true); tick(); });
    var over = document.getElementById("lfg-start-over");
    if (over) over.addEventListener("click", function () {
      clearSave(); session = null; clearInterval(timer); startMock();
    });
    document.getElementById("lfg-submit").addEventListener("click", finish);
    tick();
    if (focusIt) focusQuestion();
  }

  /* Submit pressed: warn with the exact unanswered count and
     question numbers first; the timer path calls doFinish()
     directly so an expired attempt still auto-submits. */
  /* Submit pressed: warn with the exact unanswered count and
     question numbers first; the timer path calls doFinish()
     directly so an expired attempt still auto-submits. */
  function finish() {
    if (!session) return;
    var missing = unansweredIdx(session);
    if (!missing.length) { doFinish(); return; }
    var warn = document.getElementById("lfg-exam-warn");
    if (!warn) { doFinish(); return; }
    warn.innerHTML = "<div class='lfg-exam-warn' role='group' " +
      "aria-labelledby='lfg-warn-title' aria-describedby='lfg-warn-body'>" +
      "<h3 id='lfg-warn-title' tabindex='-1'>" +
      esc(x("warn_title", { n: missing.length })) + "</h3>" +
      "<p id='lfg-warn-body'>" + esc(x("warn_body", {
        list: missing.map(function (i) { return i + 1; }).join(", ")
      })) + "</p><p>" +
      "<button type='button' id='lfg-warn-review'>" + esc(X.review_first) + "</button>" +
      "<button type='button' id='lfg-warn-anyway' class='is-secondary'>" +
      esc(X.submit_anyway) + "</button>" +
      "<button type='button' id='lfg-warn-keep' class='is-secondary'>" +
      esc(X.keep_working) + "</button></p></div>";
    var title = document.getElementById("lfg-warn-title");
    if (title) anchorTo(warn, title);
    function closeWarn(refocusSubmit) {
      warn.innerHTML = "";
      if (refocusSubmit) {
        var sb = document.getElementById("lfg-submit");
        if (sb) focusOnly(sb);
      }
    }
    document.getElementById("lfg-warn-review").addEventListener("click", function () {
      session.idx = missing[0];
      saveSession();
      renderQ(true); tick();
    });
    document.getElementById("lfg-warn-anyway").addEventListener("click", function () {
      closeWarn(false); doFinish();
    });
    document.getElementById("lfg-warn-keep").addEventListener("click", function () {
      closeWarn(true);
    });
    warn.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") closeWarn(true);
    });
  }

  function showRestoreBanner(save) {
    var answered = Object.keys(save.answers || {}).length;
    root.innerHTML = "<div class='lfg-exam-restore'>" +
      "<h3 tabindex='-1' id='lfg-restore-title'>" + esc(X.restore_title) + "</h3>" +
      "<p>" + esc(x("restore_body", {
        mode: save.mode === "official" ? X.official_word : X.mock_word,
        a: answered, total: save._total,
        time: fmtLeft(save.deadline - Date.now())
      })) + "</p><p>" +
      "<button type='button' id='lfg-resume'>" + esc(X.resume) + "</button>" +
      "<button type='button' id='lfg-discard' class='is-secondary'>" +
      esc(X.discard) + "</button></p></div>";
    document.getElementById("lfg-resume").addEventListener("click", function () {
      resumeSave(save);
    });
    document.getElementById("lfg-discard").addEventListener("click", function () {
      clearSave();
      root.innerHTML = "";
      var mb = document.getElementById("lfg-start-mock");
      if (mb) anchorTo(mb, mb);
    });
  }

  function resumeSave(save) {
    var facEl = document.getElementById("lfg-exam-faculty");
    var qlangEl = document.getElementById("lfg-exam-qlang");
    if (facEl && FACULTY_NAMES[save.faculty]) facEl.value = save.faculty;
    syncQlang();
    if (qlangEl && (save.qlang === "en" || save.qlang === "vi"))
      qlangEl.value = save.qlang;
    function begin(qs) {
      session = {
        mode: save.mode, token: save.token, qs: qs,
        idx: Math.min(save.idx || 0, qs.length - 1),
        answers: save.answers || {}, faculty: save.faculty,
        qlang: save.qlang, deadline: save.deadline
      };
      renderQ(true, X.restored);
      clearInterval(timer);
      timer = setInterval(tick, 1000); tick();
    }
    if (save.mode === "official") { begin(save.qs); return; }
    loadBank().then(function () {
      var byId = {};
      bank.forEach(function (q) { byId[q.id] = q; });
      var qs = [];
      for (var i = 0; i < save.qids.length; i++) {
        var q = byId[save.qids[i].id];
        if (!q) { clearSave(); root.innerHTML =
          "<p role='alert'>" + esc(T.server_error) + "</p>"; return; }
        q._order = save.qids[i].order || [0, 1, 2, 3];
        qs.push(q);
      }
      begin(qs);
    }).catch(function () {
      root.innerHTML = "<p role='alert'>" + esc(T.server_error) + "</p>";
    });
  }

  function resultHtml(passed, score, correct, total, safetyOk, safetyTotal, weakModules, isMock) {
    var html = "<div class='lfg-exam-result' role='status'><h3>" +
      esc(isMock ? T.mock_done : (passed ? T.passed : T.failed)) + "</h3><p>" +
      esc(fill(T.your_score, { score: score })) + " (" + correct + "/" + total + ") · " +
      esc(fill(T.safety_score, { n: safetyOk, total: safetyTotal })) + "</p>";
    if (!isMock && !passed) {
      html += "<p>" + esc(T.retake_advice) + "</p>";
      if (weakModules && weakModules.length) html += "<p>" + esc(T.weak_modules) + ": " +
        weakModules.map(function (m) { return esc(T.module_check) + " " + m; }).join(", ") + "</p>";
    }
    return html + "</div>";
  }

  function focusResult() {
    var h = root.querySelector(".lfg-exam-result h3");
    if (h) { h.setAttribute("tabindex", "-1"); anchorTo(root, h); }
  }

  function doFinish() {
    if (!session) return;
    clearInterval(timer);
    var s = session; session = null;
    if (s.mode === "official") {
      root.innerHTML = "<p role='status'>…</p>";
      fetch("/api/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: s.token, answers: s.answers })
      }).then(function (r) {
        return r.json().then(function (j) { return [r.status, j]; });
      }).then(function (pair) {
        var j = pair[1];
        if (pair[0] !== 200) {
          /* Gate refusal at issue time: the sitting is consumed
             server-side, so show the localised gate error instead
             of offering a retry that cannot succeed. */
          if (gateErrorText(j)) {
            clearSave();
            showGateError(j);
            var gateErr = new Error("gate_error");
            gateErr.gate = true;
            throw gateErr;
          }
          throw new Error("submit");
        }
        clearSave();
        root.innerHTML = resultHtml(j.passed, j.score, j.correct, j.total,
          j.safetyOk, j.safetyTotal, j.weakModules, false);
        if (j.passed && j.certificate &&
            j.certificate.status === "pending_portfolio")
          showPending(j.certificate);
        else if (j.passed && j.certificate) showCertificate(j.certificate);
        focusResult();
      }).catch(function (err) {
        if (err && err.gate) return;
        /* Keep the attempt (and its autosave) so the learner can
           retry the submit instead of losing the sitting. */
        session = s;
        session.submitFailed = true;
        saveSession();
        renderQ(false, T.server_error);
        var sb = document.getElementById("lfg-submit");
        if (sb) anchorTo(root, sb);
      });
      return;
    }
    clearSave();
    var correct = 0, safetyOk = 0, safetyTotal = 0, weak = {};
    s.qs.forEach(function (q) {
      var body = q[s.qlang] || q.en;
      var ok = s.answers[q.id] === body.answer;
      if (ok) correct++; else weak[q.module] = (weak[q.module] || 0) + 1;
      if (q.safety) { safetyTotal++; if (ok) safetyOk++; }
    });
    var score = Math.round(correct / s.qs.length * 100);
    var html = resultHtml(false, score, correct, s.qs.length, safetyOk, safetyTotal, null, true);
    html += "<div class='lfg-exam-review'>";
    s.qs.forEach(function (q, i) {
      var body = q[s.qlang] || q.en;
      var ok = s.answers[q.id] === body.answer;
      html += "<div class='lfg-exam-rev'><p><b>" + (i + 1) + ". " + esc(ok ? T.correct : (s.answers[q.id] == null ? (T.unanswered || T.incorrect) : T.incorrect)) +
        "</b> — " + esc(body.q) + "</p><p>" + esc(body.options[body.answer]) + "</p><p><i>" +
        esc(T.explanation) + ":</i> " + esc(body.why) + "</p></div>";
    });
    html += "</div>";
    root.innerHTML = html;
    focusResult();
  }

  function showPending(cert) {
    var el = document.getElementById("lfg-certificate");
    if (!el) return;
    var vi = LANG === "vi";
    el.innerHTML = "<div role='status'><h3>" + esc(vi
      ? "Đậu thi — giai đoạn 2: portfolio / vấn đáp"
      : "Exam passed — Stage 2: portfolio / viva") + "</h3><p>" + esc(vi
      ? "Mã chứng nhận đang chờ (pending) của bạn: "
      : "Your pending certificate number: ")
      + "<b>" + esc(cert.code) + "</b>. " + esc(vi
      ? "Đây chưa phải chứng nhận có hiệu lực. Nộp portfolio/đề án kèm mã này trên trang chương trình; chứng nhận chỉ được cấp sau khi Hội đồng duyệt và vấn đáp."
      : "This is not yet a valid certificate. Submit your portfolio/project with this number on the programme page; the certificate is issued only after Assessment Board approval and viva.")
      + "</p><p><a href='/academy/practitioner/#lfg-portfolio'>" + esc(vi
      ? "Nộp portfolio / tra trạng thái" : "Submit portfolio / check status")
      + "</a></p></div>";
  }

  function showCertificate(cert) {
    var el = document.getElementById("lfg-certificate");
    if (window.LFGRenderCertificate) {
      window.LFGRenderCertificate(el, cert, T.download_cert);
    }
  }

  var examForm = document.getElementById("lfg-exam-form");
  /* form-state-2026-12-18: faculty/qlang only; never the name */
  var examParams = new URLSearchParams(location.search);
  if (examForm) examForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var next = new URLSearchParams(location.search);
    var fac = document.getElementById("lfg-exam-faculty");
    var qlang = document.getElementById("lfg-exam-qlang");
    if (fac && fac.value) next.set("faculty", fac.value); else next.delete("faculty");
    if (qlang && qlang.value) next.set("qlang", qlang.value); else next.delete("qlang");
    var qs = next.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  });
  var facParam = examParams.get("faculty");
  var facEl = document.getElementById("lfg-exam-faculty");
  if (facEl && facParam) {
    if (FACULTY_NAMES[facParam.toUpperCase()]) {
      facEl.value = facParam.toUpperCase();
    } else if (root) {
      root.innerHTML = "<p role='alert'>" + esc(LANG === "vi"
        ? "Mã khoa trong liên kết không hợp lệ; hãy chọn khoa trước khi thi."
        : "The faculty code in this link is not valid; please choose your faculty before sitting.") + "</p>";
    }
  }
  var qlangParam = examParams.get("qlang");
  var qlangEl = document.getElementById("lfg-exam-qlang");
  if (qlangEl && (qlangParam === "en" || qlangParam === "vi")) {
    qlangEl.value = qlangParam;
  }
  var mockBtn = document.getElementById("lfg-start-mock");
  var offBtn = document.getElementById("lfg-start-official");
  if (mockBtn) mockBtn.addEventListener("click", startMock);
  if (offBtn) offBtn.addEventListener("click", startOfficial);
  var facEl = document.getElementById("lfg-exam-faculty");
  if (facEl) facEl.addEventListener("change", syncQlang);
  syncQlang();
  /* exam-ux-2026-12-31 wiring: clear form errors as the learner
     fixes them, mark the bottom-nav item visually only
     (the single current-page marker stays in the breadcrumb), offer to
     resume an autosaved unfinished attempt. */
  ["lfg-exam-name", "lfg-exam-honour"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", function () { clearFormError(el); });
    el.addEventListener("change", function () { clearFormError(el); });
  });
  document.querySelectorAll(".lfg-bottomnav a").forEach(function (a) {
    var target = (a.getAttribute("href") || "").split("#")[0];
    if (target && location.pathname === target)
      a.classList.add("is-current");
  });
  ensureAdultCheckbox();
  window.addEventListener("beforeunload", saveSession);
  var savedAttempt = readSave();
  if (savedAttempt && root) showRestoreBanner(savedAttempt);
})();
