/* Academy pathway + open-course track assessment (17/12/2026).
   Server-graded: questions come without answers from
   /api/academy/pathway/start or /api/academy/track/start; the named
   certificate is issued by the server into the registry and rendered by
   academy-cert.js. Interface strings in 12 languages; questions EN/VI;
   certificate face English.
   exam-ux-2026-12-31: focus management on question change, question
   map, unanswered warning + count, autosave/restore of the unfinished
   attempt on this device (token + questions + answers, no name), and
   form errors in the page language. */
(function () {
  "use strict";
  var STR = {
    en: { q: "Question {n} of {total}", submit: "Submit answers", passed: "You passed", failed: "Not yet passed", score: "Your score: {score} / 100", safety: "Safety questions: {n} of {total} correct", error: "The assessment server could not be reached, or a requirement was not met. Please check the form and try again.", print: "Download / print certificate (PDF)", time: "Time left" },
    vi: { q: "Câu {n} / {total}", submit: "Nộp bài", passed: "Bạn đã đạt", failed: "Chưa đạt", score: "Điểm của bạn: {score} / 100", safety: "Câu an toàn: đúng {n} / {total}", error: "Không kết nối được máy chủ đánh giá, hoặc điều kiện chưa đủ. Hãy kiểm tra biểu mẫu và thử lại.", print: "Tải / in chứng nhận (PDF)", time: "Thời gian còn lại" },
    zh: { q: "第 {n} / {total} 题", submit: "提交答案", passed: "您已通过", failed: "尚未通过", score: "您的分数：{score} / 100", safety: "安全题：答对 {n} / {total}", error: "无法连接评估服务器，或条件未满足。请检查表单后重试。", print: "下载 / 打印证书 (PDF)", time: "剩余时间" },
    hi: { q: "प्रश्न {n} / {total}", submit: "उत्तर जमा करें", passed: "आप उत्तीर्ण हुए", failed: "अभी उत्तीर्ण नहीं", score: "आपका स्कोर: {score} / 100", safety: "सुरक्षा प्रश्न: {n} / {total} सही", error: "मूल्यांकन सर्वर से संपर्क नहीं हुआ, या शर्त पूरी नहीं हुई। फ़ॉर्म जाँचकर फिर कोशिश करें।", print: "प्रमाणपत्र डाउनलोड / प्रिंट करें (PDF)", time: "शेष समय" },
    es: { q: "Pregunta {n} de {total}", submit: "Enviar respuestas", passed: "Ha aprobado", failed: "Aún no ha aprobado", score: "Su puntuación: {score} / 100", safety: "Preguntas de seguridad: {n} de {total} correctas", error: "No se pudo contactar el servidor de evaluación o no se cumplió un requisito. Revise el formulario e inténtelo de nuevo.", print: "Descargar / imprimir certificado (PDF)", time: "Tiempo restante" },
    fr: { q: "Question {n} sur {total}", submit: "Envoyer les réponses", passed: "Vous avez réussi", failed: "Pas encore réussi", score: "Votre score : {score} / 100", safety: "Questions de sécurité : {n} sur {total} correctes", error: "Le serveur d'évaluation est injoignable ou une condition n'est pas remplie. Vérifiez le formulaire et réessayez.", print: "Télécharger / imprimer le certificat (PDF)", time: "Temps restant" },
    ar: { q: "السؤال {n} من {total}", submit: "إرسال الإجابات", passed: "لقد نجحت", failed: "لم تنجح بعد", score: "درجتك: {score} / 100", safety: "أسئلة السلامة: {n} من {total} صحيحة", error: "تعذّر الاتصال بخادم التقييم أو لم يتحقق شرط. تحقق من النموذج وحاول مجددًا.", print: "تنزيل / طباعة الشهادة (PDF)", time: "الوقت المتبقي" },
    bn: { q: "প্রশ্ন {n} / {total}", submit: "উত্তর জমা দিন", passed: "আপনি উত্তীর্ণ হয়েছেন", failed: "এখনো উত্তীর্ণ হননি", score: "আপনার স্কোর: {score} / 100", safety: "নিরাপত্তা প্রশ্ন: {n} / {total} সঠিক", error: "মূল্যায়ন সার্ভারে পৌঁছানো যায়নি, অথবা শর্ত পূরণ হয়নি। ফর্ম যাচাই করে আবার চেষ্টা করুন।", print: "সনদ ডাউনলোড / প্রিন্ট করুন (PDF)", time: "বাকি সময়" },
    pt: { q: "Pergunta {n} de {total}", submit: "Enviar respostas", passed: "Você foi aprovado", failed: "Ainda não aprovado", score: "Sua pontuação: {score} / 100", safety: "Perguntas de segurança: {n} de {total} corretas", error: "Não foi possível contactar o servidor de avaliação ou um requisito não foi cumprido. Verifique o formulário e tente novamente.", print: "Baixar / imprimir certificado (PDF)", time: "Tempo restante" },
    ru: { q: "Вопрос {n} из {total}", submit: "Отправить ответы", passed: "Вы сдали", failed: "Пока не сдали", score: "Ваш результат: {score} / 100", safety: "Вопросы безопасности: верно {n} из {total}", error: "Не удалось связаться с сервером оценки или условие не выполнено. Проверьте форму и попробуйте снова.", print: "Скачать / распечатать сертификат (PDF)", time: "Осталось времени" },
    ur: { q: "سوال {n} / {total}", submit: "جوابات جمع کریں", passed: "آپ کامیاب ہوئے", failed: "ابھی کامیاب نہیں", score: "آپ کا اسکور: {score} / 100", safety: "حفاظتی سوالات: {n} / {total} درست", error: "تشخیصی سرور سے رابطہ نہیں ہوا، یا شرط پوری نہیں ہوئی۔ فارم جانچ کر دوبارہ کوشش کریں۔", print: "سرٹیفکیٹ ڈاؤن لوڈ / پرنٹ کریں (PDF)", time: "باقی وقت" },
    id: { q: "Soal {n} dari {total}", submit: "Kirim jawaban", passed: "Anda lulus", failed: "Belum lulus", score: "Skor Anda: {score} / 100", safety: "Soal keselamatan: {n} dari {total} benar", error: "Server penilaian tidak dapat dihubungi, atau syarat belum terpenuhi. Periksa formulir dan coba lagi.", print: "Unduh / cetak sertifikat (PDF)", time: "Sisa waktu" }
  };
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
  var lang = (document.documentElement.lang || "en").slice(0, 2);
  var T = STR[lang] || STR.en;
  var X = UX[lang] || UX.en;
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fill(s, o) {
    return String(s).replace(/\{(\w+)\}/g, function (_, k) {
      return o[k] != null ? o[k] : "{" + k + "}";
    });
  }
  function x(key, vars) { return fill(X[key] || UX.en[key] || key, vars || {}); }
  function fmtLeft(ms) {
    var left = Math.max(0, ms);
    return Math.floor(left / 60000) + ":" +
      ("0" + Math.floor(left % 60000 / 1000)).slice(-2);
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
  document.querySelectorAll("form[data-assessment]").forEach(function (form) {
    var kind = form.getAttribute("data-assessment"); // pathway | track
    var root = form.parentNode.querySelector("[data-assessment-root]");
    var certEl = form.parentNode.querySelector("[data-assessment-cert]");
    var session = null, timer = null;
    form.addEventListener("submit", function (ev) { ev.preventDefault(); start(); });
    function val(name) {
      var el = form.querySelector("[name=" + name + "]");
      return el ? el.value : "";
    }
    function code() {
      return form.getAttribute("data-code") || val(kind === "pathway" ? "pathway" : "track");
    }
    function saveKey() {
      return "lfg-assessment-save-v1:" + kind + ":" + code();
    }
    function saveSession() {
      if (!session) return;
      try {
        localStorage.setItem(saveKey(), JSON.stringify({
          v: 1, token: session.token, qs: session.qs, idx: session.idx,
          answers: session.answers, deadline: session.deadline
        }));
      } catch (e) { /* storage unavailable: attempt continues in memory */ }
    }
    function clearSave() {
      try { localStorage.removeItem(saveKey()); } catch (e) {}
    }
    function readSave() {
      try {
        var data = JSON.parse(localStorage.getItem(saveKey()) || "null");
        if (!data || data.v !== 1 || !data.qs || !data.qs.length ||
            !data.deadline) return null;
        if (data.deadline <= Date.now()) { clearSave(); return null; }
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
    function formError(field, msg) {
      root.innerHTML = "<p class='lfg-exam-form-error' role='alert'>" +
        esc(msg) + "</p>";
      if (field) {
        field.setAttribute("aria-invalid", "true");
        anchorTo(field, field);
        var clear = function () {
          field.removeAttribute("aria-invalid");
          field.removeEventListener("input", clear);
          field.removeEventListener("change", clear);
        };
        field.addEventListener("input", clear);
        field.addEventListener("change", clear);
      }
    }
    /* adult-gate-2026-12-31: separate 18+ checkbox (injected before
       the honour declaration when the form does not carry one);
       adult:true is sent to the server, which records the
       confirmation against the account. Server gate errors
       (adult_confirmation_required / learning_incomplete /
       foundation_required) are shown in the page language (12). */
    function ensureAdultCheckbox() {
      var existing = form.querySelector("[name=adult]");
      if (existing) return existing;
      var honour = form.querySelector("[name=honour]");
      if (!honour) return null;
      var p = document.createElement("p");
      var label = document.createElement("label");
      label.className = "lfg-check-row";
      var box = document.createElement("input");
      box.type = "checkbox";
      box.name = "adult";
      box.value = "true";
      box.setAttribute("type", "checkbox");
      box.setAttribute("name", "adult");
      box.setAttribute("value", "true");
      box.setAttribute("data-adult", "");
      label.appendChild(box);
      label.appendChild(document.createTextNode(" " + X.adult_label));
      p.appendChild(label);
      var honourP = honour;
      while (honourP && honourP.parentNode !== form)
        honourP = honourP.parentNode;
      if (honourP) form.insertBefore(p, honourP);
      else form.appendChild(p);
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
      root.innerHTML = "<p class='lfg-exam-form-error' role='alert' " +
        "tabindex='-1' data-gate-error>" + esc(msg) + "</p>";
      if (j.error === "adult_confirmation_required" ||
          j.error === "adult_required") {
        var box = ensureAdultCheckbox();
        if (box) {
          box.setAttribute("aria-invalid", "true");
          anchorTo(box, box);
          return true;
        }
      }
      var el = root.querySelector("[data-gate-error]");
      if (el) anchorTo(el, el);
      return true;
    }
    function start() {
      var name = val("name").trim();
      var honour = form.querySelector("[name=honour]");
      var adult = ensureAdultCheckbox();
      if (!name) { formError(form.querySelector("[name=name]"), X.name_required); return; }
      if (!adult || !adult.checked) { formError(adult, X.adult_required); return; }
      if (honour && !honour.checked) { formError(honour, X.honour_required); return; }
      var body = { name: name, qlang: val("qlang") || "en", honour: true,
        adult: true };
      if (kind === "pathway") {
        body.pathway = code();
        body.constituents = {};
        var missing = null;
        form.querySelectorAll("[data-constituent]").forEach(function (input) {
          body.constituents[input.getAttribute("data-constituent")] = input.value.trim();
          if (!input.value.trim() && !missing) missing = input;
        });
        if (missing) { formError(missing, X.constituent_required); return; }
      } else {
        body.track = code();
      }
      root.innerHTML = "<p role='status'>…</p>";
      fetch("/api/academy/" + kind + "/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }).then(function (r) {
        return r.json().then(function (j) { return [r.status, j]; });
      }).then(function (pair) {
        if (pair[0] === 401 && pair[1].error === "login_required") {
          var pfx = lang === "en" ? "" : "/" + lang;
          root.innerHTML = "<p role='alert'>" + esc(X.login_required) +
            " <a href='" + pfx + "/academy/dashboard/'>" +
            esc(X.login_link) + "</a></p>";
          return;
        }
        if (pair[0] !== 200 || !pair[1].questions) {
          if (showGateError(pair[1])) return;
          throw new Error(pair[1].error || "start");
        }
        session = { token: pair[1].token, qs: pair[1].questions, idx: 0,
          answers: {}, deadline: pair[1].deadline };
        saveSession();
        renderQ(true);
        clearInterval(timer);
        timer = setInterval(tick, 1000); tick();
      }).catch(function () {
        root.innerHTML = "<p role='alert'>" + esc(T.error) + "</p>";
      });
    }
    function tick() {
      var el = root.querySelector("[data-timer]");
      if (!el || !session) return;
      var left = Math.max(0, session.deadline - Date.now());
      el.textContent = T.time + ": " + fmtLeft(left);
      if (left <= 0 && !session.submitFailed) {
        clearInterval(timer); doFinish();
      }
    }
    function renderQ(focusIt, notice) {
      var q = session.qs[session.idx];
      var html = "";
      if (notice) html += "<p role='status'>" + esc(notice) + "</p>";
      html += "<p class='lfg-exam-meta'><span>" +
        esc(fill(T.q, { n: session.idx + 1, total: session.qs.length })) +
        "</span> · <span data-timer role='timer'></span></p>";
      html += "<p class='lfg-exam-status' data-status>" +
        esc(statusText(session)) + "</p>";
      html += qmapHtml(session);
      html += "<fieldset class='lfg-exam-q'><legend data-legend tabindex='-1'>" +
        esc(q.q) + "</legend>";
      q.options.forEach(function (opt, di) {
        var checked = session.answers[q.id] === di ? " checked" : "";
        html += "<label class='lfg-exam-opt'><input type='radio' name='lfg-aq' value='" +
          di + "'" + checked + "> " + esc(opt) + "</label>";
      });
      html += "</fieldset><p class='lfg-exam-nav'>";
      if (session.idx > 0)
        html += "<button type='button' data-prev>" + esc(X.prev) + "</button> ";
      if (session.idx < session.qs.length - 1)
        html += "<button type='button' data-next>" + esc(X.next) + "</button> ";
      html += "<button type='button' data-submit>" + esc(T.submit) + "</button></p>";
      html += "<p class='lfg-exam-saved'>" + esc(X.saved) +
        "</p><div data-warn></div>";
      root.innerHTML = html;
      root.querySelectorAll("input[name='lfg-aq']").forEach(function (r) {
        r.addEventListener("change", function () {
          session.answers[q.id] = Number(r.value);
          saveSession();
          var st = root.querySelector("[data-status]");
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
      var prev = root.querySelector("[data-prev]"),
          next = root.querySelector("[data-next]");
      if (prev) prev.addEventListener("click", function () { session.idx--; saveSession(); renderQ(true); tick(); });
      if (next) next.addEventListener("click", function () { session.idx++; saveSession(); renderQ(true); tick(); });
      root.querySelector("[data-submit]").addEventListener("click", finish);
      tick();
      if (focusIt) {
        /* Anchor quiz top so status/question map stay in view. */
        anchorTo(root, root.querySelector("[data-legend]"));
      }
    }
    function finish() {
      if (!session) return;
      var missing = unansweredIdx(session);
      if (!missing.length) { doFinish(); return; }
      var warn = root.querySelector("[data-warn]");
      if (!warn) { doFinish(); return; }
      warn.innerHTML = "<div class='lfg-exam-warn' role='group' " +
        "aria-labelledby='lfg-awarn-title' aria-describedby='lfg-awarn-body'>" +
        "<h3 id='lfg-awarn-title' tabindex='-1'>" +
        esc(x("warn_title", { n: missing.length })) + "</h3>" +
        "<p id='lfg-awarn-body'>" + esc(x("warn_body", {
          list: missing.map(function (i) { return i + 1; }).join(", ")
        })) + "</p><p>" +
        "<button type='button' data-warn-review>" + esc(X.review_first) + "</button>" +
        "<button type='button' data-warn-anyway class='is-secondary'>" +
        esc(X.submit_anyway) + "</button>" +
        "<button type='button' data-warn-keep class='is-secondary'>" +
        esc(X.keep_working) + "</button></p></div>";
      var title = warn.querySelector("#lfg-awarn-title");
      if (title) anchorTo(warn, title);
      function closeWarn(refocusSubmit) {
        warn.innerHTML = "";
        if (refocusSubmit) {
          var sb = root.querySelector("[data-submit]");
          if (sb) focusOnly(sb);
        }
      }
      warn.querySelector("[data-warn-review]").addEventListener("click", function () {
        session.idx = missing[0];
        saveSession();
        renderQ(true); tick();
      });
      warn.querySelector("[data-warn-anyway]").addEventListener("click", function () {
        closeWarn(false); doFinish();
      });
      warn.querySelector("[data-warn-keep]").addEventListener("click", function () {
        closeWarn(true);
      });
      warn.addEventListener("keydown", function (ev) {
        if (ev.key === "Escape") closeWarn(true);
      });
    }
    function doFinish() {
      if (!session) return;
      clearInterval(timer);
      var s = session; session = null;
      root.innerHTML = "<p role='status'>…</p>";
      fetch("/api/academy/" + kind + "/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: s.token, answers: s.answers })
      }).then(function (r) {
        return r.json().then(function (j) { return [r.status, j]; });
      }).then(function (pair) {
        var j = pair[1];
        if (pair[0] !== 200) {
          /* Gate refusal at issue time: the sitting is consumed
             server-side; show the localised gate error, no retry. */
          if (gateErrorText(j)) {
            clearSave();
            showGateError(j);
            return;
          }
          throw new Error(j.error || "submit");
        }
        clearSave();
        root.innerHTML = "<div class='lfg-exam-result' role='status'><h3 tabindex='-1'>" +
          esc(j.passed ? T.passed : T.failed) + "</h3><p>" +
          esc(fill(T.score, { score: j.score })) + " (" + j.correct + "/" + j.total +
          ") · " + esc(fill(T.safety, { n: j.safetyOk, total: j.safetyTotal })) +
          "</p></div>";
        if (j.passed && j.certificate && window.LFGRenderCertificate)
          window.LFGRenderCertificate(certEl, j.certificate, T.print);
        var h = root.querySelector(".lfg-exam-result h3");
        if (h) anchorTo(root, h);
      }).catch(function () {
        session = s;
        session.submitFailed = true;
        saveSession();
        renderQ(false, T.error);
        var sb = root.querySelector("[data-submit]");
        if (sb) anchorTo(root, sb);
      });
    }
    function showRestoreBanner(save) {
      var answered = Object.keys(save.answers || {}).length;
      root.innerHTML = "<div class='lfg-exam-restore'>" +
        "<h3 tabindex='-1'>" + esc(X.restore_title) + "</h3>" +
        "<p>" + esc(x("restore_body", {
          mode: X.official_word, a: answered, total: save.qs.length,
          time: fmtLeft(save.deadline - Date.now())
        })) + "</p><p>" +
        "<button type='button' data-resume>" + esc(X.resume) + "</button>" +
        "<button type='button' data-discard class='is-secondary'>" +
        esc(X.discard) + "</button></p></div>";
      root.querySelector("[data-resume]").addEventListener("click", function () {
        session = {
          token: save.token, qs: save.qs,
          idx: Math.min(save.idx || 0, save.qs.length - 1),
          answers: save.answers || {}, deadline: save.deadline
        };
        renderQ(true, X.restored);
        clearInterval(timer);
        timer = setInterval(tick, 1000); tick();
      });
      root.querySelector("[data-discard]").addEventListener("click", function () {
        clearSave();
        root.innerHTML = "";
        var nameEl = form.querySelector("[name=name]");
        if (nameEl) anchorTo(nameEl, nameEl);
      });
    }
    ensureAdultCheckbox();
    window.addEventListener("beforeunload", saveSession);
    var savedAttempt = readSave();
    if (savedAttempt && root) showRestoreBanner(savedAttempt);
  });
})();
