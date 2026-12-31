/* academy-account 17/12/2026: learner account for the Academy.
   Loaded on every Academy page (inserts the account link into
   .academy-subnav) and on /academy/dashboard/ where it renders into
   <section id="lfg-account" data-lang="..">. Talks to POST /api/account
   (JSON, header X-LFG-Account: 1, HttpOnly session cookie).
   Vanilla JS, no libraries. All server text is inserted with
   textContent only — never innerHTML. RTL follows document.dir. */
(function () {
  "use strict";

  var LANGS = ["en", "vi", "zh", "hi", "es", "fr", "ar", "bn", "pt", "ru", "ur", "id"];
  var LANG_NAMES = {
    en: "English", vi: "Tiếng Việt", zh: "中文", hi: "हिन्दी",
    es: "Español", fr: "Français", ar: "العربية", bn: "বাংলা",
    pt: "Português", ru: "Русский", ur: "اردو", id: "Bahasa Indonesia"
  };

  var I18N = {
    en: {
      login: "Log in", register: "Register", logout: "Log out",
      forgot: "Forgot password?", reset: "Reset password",
      myAccount: "My account", name: "Full name", email: "Email",
      password: "Password", curPw: "Current password", newPw: "New password",
      create: "Create account", courses: "My courses",
      cont: "Continue learning", history: "Exam history",
      certs: "My certificates", view: "View certificate", verify: "Verify",
      print: "Print certificate", claim: "Add a certificate to my account",
      certCode: "Certificate code", changePw: "Change password",
      del: "Delete account", save: "Save", passed: "Passed",
      failed: "Not passed", noCerts: "You have no certificates yet.",
      noCourses: "You have not started any course yet.", profile: "Profile",
      language: "Language", hello: "Hello, {name}",
      lessons: "{n} lessons completed", date: "Date", programme: "Programme",
      level: "Level", score: "Score", issued: "Issued", expiry: "Valid until",
      status: "Status", result: "Result", code: "Code", kind: "Type",
      examPractice: "Practice exam", examOfficial: "Official exam",
      sendReset: "Send reset link",
      forgotSent: "If an account exists for this email, we have sent a password reset link.",
      savedMsg: "Saved.", pwChanged: "Your password has been changed.",
      claimOk: "Certificate added to your account.",
      delWarn: "Deleting your account is permanent. Your profile, progress and exam history will be removed and cannot be recovered.",
      delStep2: "I understand — delete my account permanently",
      cancel: "Cancel", loading: "Loading…", loginRegister: "Log in / Register",
      noAttempts: "No exam attempts yet.", memberSince: "Member since",
      claimIntro: "Enter the certificate code and the email address used for the exam.",
      deletedMsg: "Your account has been deleted.",
      resetDone: "Your password has been reset. Please log in.",
      forgotIntro: "Enter your email and we will send you a link to reset your password.",
      resetIntro: "Choose a new password for your account.",
      err_email_taken: "This email already has an account. Please log in instead.",
      err_invalid_credentials: "Email or password is incorrect.",
      err_weak_password: "This password is too weak. Please choose a longer password.",
      err_bad_password: "This password is not acceptable. Please choose a different password.",
      err_cert_not_found: "Certificate not found. Please check the code.",
      err_cert_name_mismatch: "This certificate does not match the email address provided.",
      err_cert_already_claimed: "This certificate is already in an account.",
      err_rate_limited: "Too many attempts. Please wait a while and try again.",
      err_generic: "Something went wrong. Please try again.",
      err_invalid_email: "Please enter a valid email address.",
      err_invalid_token: "This reset link is invalid or has expired. Please request a new one.",
      err_wrong_password: "The password you entered is incorrect.",
      orWord: "or",
      err_google_invalid: "Google sign-in failed. Please try again or use email and password.",
      err_google_not_configured: "Google sign-in is not available yet. Please use email and password.",
      err_google_mismatch: "This email is already linked to a different Google account. Please use email and password."
    },
    vi: {
      login: "Đăng nhập", register: "Đăng ký", logout: "Đăng xuất",
      forgot: "Quên mật khẩu?", reset: "Đặt lại mật khẩu",
      myAccount: "Tài khoản của tôi", name: "Họ và tên", email: "Email",
      password: "Mật khẩu", curPw: "Mật khẩu hiện tại", newPw: "Mật khẩu mới",
      create: "Tạo tài khoản", courses: "Khóa đang học",
      cont: "Học tiếp", history: "Lịch sử thi",
      certs: "Bằng cấp của tôi", view: "Xem bằng", verify: "Tra cứu bằng",
      print: "In bằng", claim: "Nhận bằng vào tài khoản",
      certCode: "Mã bằng", changePw: "Đổi mật khẩu",
      del: "Xóa tài khoản", save: "Lưu", passed: "Đạt",
      failed: "Chưa đạt", noCerts: "Bạn chưa có bằng nào.",
      noCourses: "Bạn chưa học khóa nào.", profile: "Hồ sơ",
      language: "Ngôn ngữ", hello: "Xin chào, {name}",
      lessons: "Đã học {n} bài", date: "Ngày", programme: "Chương trình",
      level: "Cấp độ", score: "Điểm", issued: "Ngày cấp", expiry: "Hạn đến",
      status: "Trạng thái", result: "Kết quả", code: "Mã", kind: "Loại",
      examPractice: "Thi thử", examOfficial: "Thi chính thức",
      sendReset: "Gửi link đặt lại mật khẩu",
      forgotSent: "Nếu email này có tài khoản, chúng tôi đã gửi link đặt lại mật khẩu.",
      savedMsg: "Đã lưu.", pwChanged: "Đã đổi mật khẩu.",
      claimOk: "Đã nhận bằng vào tài khoản của bạn.",
      delWarn: "Xóa tài khoản là vĩnh viễn. Hồ sơ, tiến độ học và lịch sử thi sẽ bị xóa và không khôi phục được.",
      delStep2: "Tôi hiểu — xóa tài khoản vĩnh viễn",
      cancel: "Hủy", loading: "Đang tải…", loginRegister: "Đăng nhập / Đăng ký",
      noAttempts: "Chưa có lượt thi nào.", memberSince: "Thành viên từ",
      claimIntro: "Nhập mã bằng và email đã dùng khi thi.",
      deletedMsg: "Tài khoản của bạn đã bị xóa.",
      resetDone: "Đã đặt lại mật khẩu. Vui lòng đăng nhập.",
      forgotIntro: "Nhập email của bạn, chúng tôi sẽ gửi link đặt lại mật khẩu.",
      resetIntro: "Chọn mật khẩu mới cho tài khoản của bạn.",
      err_email_taken: "Email này đã có tài khoản. Vui lòng đăng nhập.",
      err_invalid_credentials: "Email hoặc mật khẩu không đúng.",
      err_weak_password: "Mật khẩu quá yếu. Vui lòng chọn mật khẩu dài hơn.",
      err_bad_password: "Mật khẩu này không được chấp nhận. Vui lòng chọn mật khẩu khác.",
      err_cert_not_found: "Không tìm thấy bằng. Vui lòng kiểm tra lại mã bằng.",
      err_cert_name_mismatch: "Bằng này không khớp với email đã nhập.",
      err_cert_already_claimed: "Bằng này đã nằm trong một tài khoản.",
      err_rate_limited: "Quá nhiều lần thử. Vui lòng chờ một lúc rồi thử lại.",
      err_generic: "Có lỗi xảy ra. Vui lòng thử lại.",
      err_invalid_email: "Vui lòng nhập email hợp lệ.",
      err_invalid_token: "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu link mới.",
      err_wrong_password: "Mật khẩu bạn nhập không đúng.",
      orWord: "hoặc",
      err_google_invalid: "Đăng nhập bằng Google không thành công. Vui lòng thử lại hoặc dùng email và mật khẩu.",
      err_google_not_configured: "Đăng nhập bằng Google chưa sẵn sàng. Vui lòng dùng email và mật khẩu.",
      err_google_mismatch: "Email này đã gắn với một tài khoản Google khác. Vui lòng dùng email và mật khẩu."
    },
    zh: {
      login: "登录", register: "注册", logout: "退出登录",
      forgot: "忘记密码？", reset: "重置密码",
      myAccount: "我的账户", name: "姓名", email: "电子邮箱",
      password: "密码", curPw: "当前密码", newPw: "新密码",
      create: "创建账户", courses: "我的课程",
      cont: "继续学习", history: "考试记录",
      certs: "我的证书", view: "查看证书", verify: "验证证书",
      print: "打印证书", claim: "将证书添加到我的账户",
      certCode: "证书编号", changePw: "修改密码",
      del: "删除账户", save: "保存", passed: "通过",
      failed: "未通过", noCerts: "您还没有证书。",
      noCourses: "您还没有开始任何课程。", profile: "个人资料",
      language: "语言", hello: "您好，{name}",
      lessons: "已完成 {n} 节课", date: "日期", programme: "项目",
      level: "级别", score: "分数", issued: "颁发日期", expiry: "有效期至",
      status: "状态", result: "结果", code: "编号", kind: "类型",
      examPractice: "练习考试", examOfficial: "正式考试",
      sendReset: "发送重置链接",
      forgotSent: "如果该邮箱已注册账户，我们已发送密码重置链接。",
      savedMsg: "已保存。", pwChanged: "密码已修改。",
      claimOk: "证书已添加到您的账户。",
      delWarn: "删除账户是永久性的。您的资料、学习进度和考试记录将被删除，无法恢复。",
      delStep2: "我明白——永久删除我的账户",
      cancel: "取消", loading: "加载中…", loginRegister: "登录 / 注册",
      noAttempts: "暂无考试记录。", memberSince: "注册于",
      claimIntro: "输入证书编号和考试时使用的电子邮箱。",
      deletedMsg: "您的账户已删除。",
      resetDone: "密码已重置，请登录。",
      forgotIntro: "输入您的电子邮箱，我们将发送重置密码的链接。",
      resetIntro: "为您的账户设置新密码。",
      err_email_taken: "该邮箱已有账户，请直接登录。",
      err_invalid_credentials: "电子邮箱或密码不正确。",
      err_weak_password: "密码太弱，请设置更长的密码。",
      err_bad_password: "该密码不可用，请换一个密码。",
      err_cert_not_found: "未找到证书，请检查编号。",
      err_cert_name_mismatch: "该证书与所填电子邮箱不匹配。",
      err_cert_already_claimed: "该证书已添加到某个账户。",
      err_rate_limited: "尝试次数过多，请稍后再试。",
      err_generic: "出现错误，请重试。",
      err_invalid_email: "请输入有效的电子邮箱地址。",
      err_invalid_token: "重置链接无效或已过期，请重新申请。",
      err_wrong_password: "您输入的密码不正确。",
      orWord: "或",
      err_google_invalid: "Google 登录失败，请重试，或使用电子邮箱和密码。",
      err_google_not_configured: "Google 登录尚未开通，请使用电子邮箱和密码。",
      err_google_mismatch: "该邮箱已关联另一个 Google 账户，请使用电子邮箱和密码。"
    },
    hi: {
      login: "लॉग इन करें", register: "पंजीकरण करें", logout: "लॉग आउट करें",
      forgot: "पासवर्ड भूल गए?", reset: "पासवर्ड रीसेट करें",
      myAccount: "मेरा खाता", name: "पूरा नाम", email: "ईमेल",
      password: "पासवर्ड", curPw: "वर्तमान पासवर्ड", newPw: "नया पासवर्ड",
      create: "खाता बनाएं", courses: "मेरे पाठ्यक्रम",
      cont: "पढ़ाई जारी रखें", history: "परीक्षा इतिहास",
      certs: "मेरे प्रमाणपत्र", view: "प्रमाणपत्र देखें", verify: "सत्यापित करें",
      print: "प्रमाणपत्र छापें", claim: "प्रमाणपत्र मेरे खाते में जोड़ें",
      certCode: "प्रमाणपत्र कोड", changePw: "पासवर्ड बदलें",
      del: "खाता हटाएं", save: "सहेजें", passed: "उत्तीर्ण",
      failed: "उत्तीर्ण नहीं", noCerts: "अभी आपके पास कोई प्रमाणपत्र नहीं है।",
      noCourses: "आपने अभी कोई पाठ्यक्रम शुरू नहीं किया है।", profile: "प्रोफ़ाइल",
      language: "भाषा", hello: "नमस्ते, {name}",
      lessons: "{n} पाठ पूरे किए", date: "तिथि", programme: "कार्यक्रम",
      level: "स्तर", score: "अंक", issued: "जारी किया गया", expiry: "वैधता समाप्ति",
      status: "स्थिति", result: "परिणाम", code: "कोड", kind: "प्रकार",
      examPractice: "अभ्यास परीक्षा", examOfficial: "आधिकारिक परीक्षा",
      sendReset: "रीसेट लिंक भेजें",
      forgotSent: "यदि इस ईमेल से खाता है, तो हमने पासवर्ड रीसेट लिंक भेज दिया है।",
      savedMsg: "सहेजा गया।", pwChanged: "आपका पासवर्ड बदल दिया गया है।",
      claimOk: "प्रमाणपत्र आपके खाते में जोड़ दिया गया है।",
      delWarn: "खाता हटाना स्थायी है। आपकी प्रोफ़ाइल, प्रगति और परीक्षा इतिहास हट जाएगा और वापस नहीं मिलेगा।",
      delStep2: "मैं समझता/समझती हूँ — मेरा खाता स्थायी रूप से हटाएं",
      cancel: "रद्द करें", loading: "लोड हो रहा है…", loginRegister: "लॉग इन / पंजीकरण",
      noAttempts: "अभी कोई परीक्षा प्रयास नहीं है।", memberSince: "सदस्यता प्रारंभ",
      claimIntro: "प्रमाणपत्र कोड और परीक्षा में उपयोग किया गया ईमेल दर्ज करें।",
      deletedMsg: "आपका खाता हटा दिया गया है।",
      resetDone: "आपका पासवर्ड रीसेट हो गया है। कृपया लॉग इन करें।",
      forgotIntro: "अपना ईमेल दर्ज करें, हम पासवर्ड रीसेट करने का लिंक भेजेंगे।",
      resetIntro: "अपने खाते के लिए नया पासवर्ड चुनें।",
      err_email_taken: "इस ईमेल से पहले से खाता है। कृपया लॉग इन करें।",
      err_invalid_credentials: "ईमेल या पासवर्ड गलत है।",
      err_weak_password: "यह पासवर्ड बहुत कमजोर है। कृपया लंबा पासवर्ड चुनें।",
      err_bad_password: "यह पासवर्ड स्वीकार्य नहीं है। कृपया दूसरा पासवर्ड चुनें।",
      err_cert_not_found: "प्रमाणपत्र नहीं मिला। कृपया कोड जांचें।",
      err_cert_name_mismatch: "यह प्रमाणपत्र दिए गए ईमेल से मेल नहीं खाता।",
      err_cert_already_claimed: "यह प्रमाणपत्र पहले से किसी खाते में है।",
      err_rate_limited: "बहुत अधिक प्रयास हुए हैं। कृपया कुछ देर बाद फिर प्रयास करें।",
      err_generic: "कुछ गलत हो गया। कृपया फिर प्रयास करें।",
      err_invalid_email: "कृपया सही ईमेल पता दर्ज करें।",
      err_invalid_token: "यह रीसेट लिंक अमान्य है या समाप्त हो गया है। कृपया नया लिंक मांगें।",
      err_wrong_password: "आपने जो पासवर्ड दर्ज किया वह गलत है।",
      orWord: "या",
      err_google_invalid: "Google साइन-इन विफल रहा। कृपया फिर प्रयास करें या ईमेल और पासवर्ड का उपयोग करें।",
      err_google_not_configured: "Google साइन-इन अभी उपलब्ध नहीं है। कृपया ईमेल और पासवर्ड का उपयोग करें।",
      err_google_mismatch: "यह ईमेल पहले से किसी अन्य Google खाते से जुड़ा है। कृपया ईमेल और पासवर्ड का उपयोग करें।"
    },
    es: {
      login: "Iniciar sesión", register: "Registrarse", logout: "Cerrar sesión",
      forgot: "¿Olvidó su contraseña?", reset: "Restablecer contraseña",
      myAccount: "Mi cuenta", name: "Nombre completo", email: "Correo electrónico",
      password: "Contraseña", curPw: "Contraseña actual", newPw: "Nueva contraseña",
      create: "Crear cuenta", courses: "Mis cursos",
      cont: "Seguir aprendiendo", history: "Historial de exámenes",
      certs: "Mis certificados", view: "Ver certificado", verify: "Verificar",
      print: "Imprimir certificado", claim: "Añadir un certificado a mi cuenta",
      certCode: "Código del certificado", changePw: "Cambiar contraseña",
      del: "Eliminar cuenta", save: "Guardar", passed: "Aprobado",
      failed: "No aprobado", noCerts: "Aún no tiene certificados.",
      noCourses: "Aún no ha empezado ningún curso.", profile: "Perfil",
      language: "Idioma", hello: "Hola, {name}",
      lessons: "{n} lecciones completadas", date: "Fecha", programme: "Programa",
      level: "Nivel", score: "Puntuación", issued: "Emitido", expiry: "Válido hasta",
      status: "Estado", result: "Resultado", code: "Código", kind: "Tipo",
      examPractice: "Examen de práctica", examOfficial: "Examen oficial",
      sendReset: "Enviar enlace de restablecimiento",
      forgotSent: "Si existe una cuenta con este correo, hemos enviado un enlace para restablecer la contraseña.",
      savedMsg: "Guardado.", pwChanged: "Su contraseña ha sido cambiada.",
      claimOk: "Certificado añadido a su cuenta.",
      delWarn: "Eliminar su cuenta es permanente. Su perfil, su progreso y su historial de exámenes se borrarán y no podrán recuperarse.",
      delStep2: "Lo entiendo: eliminar mi cuenta permanentemente",
      cancel: "Cancelar", loading: "Cargando…", loginRegister: "Iniciar sesión / Registrarse",
      noAttempts: "Aún no hay intentos de examen.", memberSince: "Miembro desde",
      claimIntro: "Introduzca el código del certificado y el correo usado en el examen.",
      deletedMsg: "Su cuenta ha sido eliminada.",
      resetDone: "Su contraseña ha sido restablecida. Inicie sesión.",
      forgotIntro: "Introduzca su correo y le enviaremos un enlace para restablecer su contraseña.",
      resetIntro: "Elija una nueva contraseña para su cuenta.",
      err_email_taken: "Este correo ya tiene una cuenta. Inicie sesión.",
      err_invalid_credentials: "El correo o la contraseña no son correctos.",
      err_weak_password: "Esta contraseña es demasiado débil. Elija una más larga.",
      err_bad_password: "Esta contraseña no es aceptable. Elija otra.",
      err_cert_not_found: "Certificado no encontrado. Compruebe el código.",
      err_cert_name_mismatch: "Este certificado no coincide con el correo indicado.",
      err_cert_already_claimed: "Este certificado ya está en una cuenta.",
      err_rate_limited: "Demasiados intentos. Espere un momento y vuelva a intentarlo.",
      err_generic: "Algo salió mal. Inténtelo de nuevo.",
      err_invalid_email: "Introduzca un correo electrónico válido.",
      err_invalid_token: "Este enlace no es válido o ha caducado. Solicite uno nuevo.",
      err_wrong_password: "La contraseña introducida no es correcta.",
      orWord: "o",
      err_google_invalid: "No se pudo iniciar sesión con Google. Inténtelo de nuevo o use su correo y contraseña.",
      err_google_not_configured: "El inicio de sesión con Google aún no está disponible. Use su correo y contraseña.",
      err_google_mismatch: "Este correo ya está vinculado a otra cuenta de Google. Use su correo y contraseña."
    },
    fr: {
      login: "Se connecter", register: "S’inscrire", logout: "Se déconnecter",
      forgot: "Mot de passe oublié ?", reset: "Réinitialiser le mot de passe",
      myAccount: "Mon compte", name: "Nom complet", email: "E-mail",
      password: "Mot de passe", curPw: "Mot de passe actuel", newPw: "Nouveau mot de passe",
      create: "Créer un compte", courses: "Mes cours",
      cont: "Continuer à apprendre", history: "Historique des examens",
      certs: "Mes certificats", view: "Voir le certificat", verify: "Vérifier",
      print: "Imprimer le certificat", claim: "Ajouter un certificat à mon compte",
      certCode: "Code du certificat", changePw: "Changer le mot de passe",
      del: "Supprimer le compte", save: "Enregistrer", passed: "Réussi",
      failed: "Non réussi", noCerts: "Vous n’avez pas encore de certificat.",
      noCourses: "Vous n’avez encore commencé aucun cours.", profile: "Profil",
      language: "Langue", hello: "Bonjour, {name}",
      lessons: "{n} leçons terminées", date: "Date", programme: "Programme",
      level: "Niveau", score: "Score", issued: "Délivré le", expiry: "Valable jusqu’au",
      status: "Statut", result: "Résultat", code: "Code", kind: "Type",
      examPractice: "Examen d’entraînement", examOfficial: "Examen officiel",
      sendReset: "Envoyer le lien de réinitialisation",
      forgotSent: "Si un compte existe pour cet e-mail, nous avons envoyé un lien de réinitialisation.",
      savedMsg: "Enregistré.", pwChanged: "Votre mot de passe a été changé.",
      claimOk: "Certificat ajouté à votre compte.",
      delWarn: "La suppression de votre compte est définitive. Votre profil, votre progression et votre historique d’examens seront effacés sans possibilité de récupération.",
      delStep2: "Je comprends — supprimer définitivement mon compte",
      cancel: "Annuler", loading: "Chargement…", loginRegister: "Se connecter / S’inscrire",
      noAttempts: "Aucune tentative d’examen pour le moment.", memberSince: "Membre depuis",
      claimIntro: "Saisissez le code du certificat et l’e-mail utilisé pour l’examen.",
      deletedMsg: "Votre compte a été supprimé.",
      resetDone: "Votre mot de passe a été réinitialisé. Veuillez vous connecter.",
      forgotIntro: "Saisissez votre e-mail et nous vous enverrons un lien pour réinitialiser votre mot de passe.",
      resetIntro: "Choisissez un nouveau mot de passe pour votre compte.",
      err_email_taken: "Cet e-mail a déjà un compte. Veuillez vous connecter.",
      err_invalid_credentials: "E-mail ou mot de passe incorrect.",
      err_weak_password: "Ce mot de passe est trop faible. Choisissez-en un plus long.",
      err_bad_password: "Ce mot de passe n’est pas accepté. Choisissez-en un autre.",
      err_cert_not_found: "Certificat introuvable. Vérifiez le code.",
      err_cert_name_mismatch: "Ce certificat ne correspond pas à l’e-mail indiqué.",
      err_cert_already_claimed: "Ce certificat est déjà dans un compte.",
      err_rate_limited: "Trop de tentatives. Attendez un moment puis réessayez.",
      err_generic: "Une erreur s’est produite. Veuillez réessayer.",
      err_invalid_email: "Veuillez saisir une adresse e-mail valide.",
      err_invalid_token: "Ce lien est invalide ou expiré. Demandez-en un nouveau.",
      err_wrong_password: "Le mot de passe saisi est incorrect.",
      orWord: "ou",
      err_google_invalid: "La connexion avec Google a échoué. Réessayez ou utilisez votre e-mail et votre mot de passe.",
      err_google_not_configured: "La connexion avec Google n'est pas encore disponible. Utilisez votre e-mail et votre mot de passe.",
      err_google_mismatch: "Cet e-mail est déjà lié à un autre compte Google. Utilisez votre e-mail et votre mot de passe."
    },
    ar: {
      login: "تسجيل الدخول", register: "إنشاء حساب", logout: "تسجيل الخروج",
      forgot: "هل نسيت كلمة المرور؟", reset: "إعادة تعيين كلمة المرور",
      myAccount: "حسابي", name: "الاسم الكامل", email: "البريد الإلكتروني",
      password: "كلمة المرور", curPw: "كلمة المرور الحالية", newPw: "كلمة المرور الجديدة",
      create: "إنشاء الحساب", courses: "دوراتي",
      cont: "متابعة التعلم", history: "سجل الامتحانات",
      certs: "شهاداتي", view: "عرض الشهادة", verify: "التحقق من الشهادة",
      print: "طباعة الشهادة", claim: "إضافة شهادة إلى حسابي",
      certCode: "رمز الشهادة", changePw: "تغيير كلمة المرور",
      del: "حذف الحساب", save: "حفظ", passed: "ناجح",
      failed: "غير ناجح", noCerts: "ليس لديك شهادات بعد.",
      noCourses: "لم تبدأ أي دورة بعد.", profile: "الملف الشخصي",
      language: "اللغة", hello: "مرحباً، {name}",
      lessons: "أكملت {n} درساً", date: "التاريخ", programme: "البرنامج",
      level: "المستوى", score: "الدرجة", issued: "تاريخ الإصدار", expiry: "صالحة حتى",
      status: "الحالة", result: "النتيجة", code: "الرمز", kind: "النوع",
      examPractice: "امتحان تدريبي", examOfficial: "امتحان رسمي",
      sendReset: "إرسال رابط إعادة التعيين",
      forgotSent: "إذا كان هناك حساب بهذا البريد، فقد أرسلنا رابط إعادة تعيين كلمة المرور.",
      savedMsg: "تم الحفظ.", pwChanged: "تم تغيير كلمة المرور.",
      claimOk: "أُضيفت الشهادة إلى حسابك.",
      delWarn: "حذف حسابك نهائي. سيُحذف ملفك الشخصي وتقدمك وسجل امتحاناتك ولا يمكن استعادتها.",
      delStep2: "أفهم ذلك — احذف حسابي نهائياً",
      cancel: "إلغاء", loading: "جارٍ التحميل…", loginRegister: "تسجيل الدخول / إنشاء حساب",
      noAttempts: "لا توجد محاولات امتحان بعد.", memberSince: "عضو منذ",
      claimIntro: "أدخل رمز الشهادة والبريد الإلكتروني المستخدم في الامتحان.",
      deletedMsg: "تم حذف حسابك.",
      resetDone: "تمت إعادة تعيين كلمة المرور. يرجى تسجيل الدخول.",
      forgotIntro: "أدخل بريدك الإلكتروني وسنرسل لك رابطاً لإعادة تعيين كلمة المرور.",
      resetIntro: "اختر كلمة مرور جديدة لحسابك.",
      err_email_taken: "هذا البريد لديه حساب بالفعل. يرجى تسجيل الدخول.",
      err_invalid_credentials: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      err_weak_password: "كلمة المرور ضعيفة جداً. اختر كلمة مرور أطول.",
      err_bad_password: "كلمة المرور هذه غير مقبولة. اختر كلمة مرور أخرى.",
      err_cert_not_found: "لم يُعثر على الشهادة. تحقق من الرمز.",
      err_cert_name_mismatch: "هذه الشهادة لا تطابق البريد الإلكتروني المُدخل.",
      err_cert_already_claimed: "هذه الشهادة موجودة في حساب بالفعل.",
      err_rate_limited: "محاولات كثيرة جداً. انتظر قليلاً ثم حاول مرة أخرى.",
      err_generic: "حدث خطأ ما. حاول مرة أخرى.",
      err_invalid_email: "أدخل بريداً إلكترونياً صحيحاً.",
      err_invalid_token: "رابط إعادة التعيين غير صالح أو منتهي الصلاحية. اطلب رابطاً جديداً.",
      err_wrong_password: "كلمة المرور التي أدخلتها غير صحيحة.",
      orWord: "أو",
      err_google_invalid: "فشل تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى أو استخدام البريد الإلكتروني وكلمة المرور.",
      err_google_not_configured: "تسجيل الدخول عبر Google غير متاح بعد. يرجى استخدام البريد الإلكتروني وكلمة المرور.",
      err_google_mismatch: "هذا البريد الإلكتروني مرتبط بالفعل بحساب Google آخر. يرجى استخدام البريد الإلكتروني وكلمة المرور."
    },
    bn: {
      login: "লগ ইন করুন", register: "নিবন্ধন করুন", logout: "লগ আউট করুন",
      forgot: "পাসওয়ার্ড ভুলে গেছেন?", reset: "পাসওয়ার্ড রিসেট করুন",
      myAccount: "আমার অ্যাকাউন্ট", name: "পুরো নাম", email: "ইমেল",
      password: "পাসওয়ার্ড", curPw: "বর্তমান পাসওয়ার্ড", newPw: "নতুন পাসওয়ার্ড",
      create: "অ্যাকাউন্ট তৈরি করুন", courses: "আমার কোর্স",
      cont: "শেখা চালিয়ে যান", history: "পরীক্ষার ইতিহাস",
      certs: "আমার সার্টিফিকেট", view: "সার্টিফিকেট দেখুন", verify: "যাচাই করুন",
      print: "সার্টিফিকেট ছাপুন", claim: "সার্টিফিকেট আমার অ্যাকাউন্টে যোগ করুন",
      certCode: "সার্টিফিকেট কোড", changePw: "পাসওয়ার্ড বদলান",
      del: "অ্যাকাউন্ট মুছুন", save: "সংরক্ষণ করুন", passed: "উত্তীর্ণ",
      failed: "উত্তীর্ণ হননি", noCerts: "আপনার এখনো কোনো সার্টিফিকেট নেই।",
      noCourses: "আপনি এখনো কোনো কোর্স শুরু করেননি।", profile: "প্রোফাইল",
      language: "ভাষা", hello: "হ্যালো, {name}",
      lessons: "{n}টি পাঠ শেষ করেছেন", date: "তারিখ", programme: "প্রোগ্রাম",
      level: "স্তর", score: "নম্বর", issued: "জারির তারিখ", expiry: "মেয়াদ শেষ",
      status: "অবস্থা", result: "ফলাফল", code: "কোড", kind: "ধরন",
      examPractice: "অনুশীলন পরীক্ষা", examOfficial: "আনুষ্ঠানিক পরীক্ষা",
      sendReset: "রিসেট লিংক পাঠান",
      forgotSent: "এই ইমেলে অ্যাকাউন্ট থাকলে আমরা পাসওয়ার্ড রিসেটের লিংক পাঠিয়েছি।",
      savedMsg: "সংরক্ষিত হয়েছে।", pwChanged: "আপনার পাসওয়ার্ড বদলানো হয়েছে।",
      claimOk: "সার্টিফিকেট আপনার অ্যাকাউন্টে যোগ হয়েছে।",
      delWarn: "অ্যাকাউন্ট মোছা স্থায়ী। আপনার প্রোফাইল, অগ্রগতি ও পরীক্ষার ইতিহাস মুছে যাবে এবং ফিরে পাওয়া যাবে না।",
      delStep2: "আমি বুঝেছি — আমার অ্যাকাউন্ট স্থায়ীভাবে মুছুন",
      cancel: "বাতিল করুন", loading: "লোড হচ্ছে…", loginRegister: "লগ ইন / নিবন্ধন",
      noAttempts: "এখনো কোনো পরীক্ষার চেষ্টা নেই।", memberSince: "সদস্য হয়েছেন",
      claimIntro: "সার্টিফিকেট কোড এবং পরীক্ষায় ব্যবহৃত ইমেল লিখুন।",
      deletedMsg: "আপনার অ্যাকাউন্ট মুছে ফেলা হয়েছে।",
      resetDone: "পাসওয়ার্ড রিসেট হয়েছে। অনুগ্রহ করে লগ ইন করুন।",
      forgotIntro: "আপনার ইমেল লিখুন, আমরা পাসওয়ার্ড রিসেটের লিংক পাঠাব।",
      resetIntro: "আপনার অ্যাকাউন্টের জন্য নতুন পাসওয়ার্ড বেছে নিন।",
      err_email_taken: "এই ইমেলে ইতিমধ্যে অ্যাকাউন্ট আছে। লগ ইন করুন।",
      err_invalid_credentials: "ইমেল বা পাসওয়ার্ড সঠিক নয়।",
      err_weak_password: "পাসওয়ার্ডটি খুব দুর্বল। আরও লম্বা পাসওয়ার্ড বেছে নিন।",
      err_bad_password: "এই পাসওয়ার্ড গ্রহণযোগ্য নয়। অন্য পাসওয়ার্ড বেছে নিন।",
      err_cert_not_found: "সার্টিফিকেট পাওয়া যায়নি। কোডটি যাচাই করুন।",
      err_cert_name_mismatch: "এই সার্টিফিকেট দেওয়া ইমেলের সঙ্গে মেলে না।",
      err_cert_already_claimed: "এই সার্টিফিকেট ইতিমধ্যে একটি অ্যাকাউন্টে আছে।",
      err_rate_limited: "অনেক বেশি চেষ্টা হয়েছে। কিছুক্ষণ অপেক্ষা করে আবার চেষ্টা করুন।",
      err_generic: "কিছু ভুল হয়েছে। আবার চেষ্টা করুন।",
      err_invalid_email: "সঠিক ইমেল ঠিকানা লিখুন।",
      err_invalid_token: "রিসেট লিংকটি অবৈধ বা মেয়াদোত্তীর্ণ। নতুন লিংক চান।",
      err_wrong_password: "আপনার দেওয়া পাসওয়ার্ড সঠিক নয়।",
      orWord: "অথবা",
      err_google_invalid: "Google দিয়ে সাইন ইন ব্যর্থ হয়েছে। আবার চেষ্টা করুন অথবা ইমেল ও পাসওয়ার্ড ব্যবহার করুন।",
      err_google_not_configured: "Google দিয়ে সাইন ইন এখনো চালু হয়নি। ইমেল ও পাসওয়ার্ড ব্যবহার করুন।",
      err_google_mismatch: "এই ইমেলটি ইতিমধ্যে অন্য একটি Google অ্যাকাউন্টের সঙ্গে যুক্ত। ইমেল ও পাসওয়ার্ড ব্যবহার করুন।"
    },
    pt: {
      login: "Entrar", register: "Registar-se", logout: "Sair",
      forgot: "Esqueceu a palavra-passe?", reset: "Redefinir palavra-passe",
      myAccount: "A minha conta", name: "Nome completo", email: "E-mail",
      password: "Palavra-passe", curPw: "Palavra-passe atual", newPw: "Nova palavra-passe",
      create: "Criar conta", courses: "Os meus cursos",
      cont: "Continuar a aprender", history: "Histórico de exames",
      certs: "Os meus certificados", view: "Ver certificado", verify: "Verificar",
      print: "Imprimir certificado", claim: "Adicionar um certificado à minha conta",
      certCode: "Código do certificado", changePw: "Alterar palavra-passe",
      del: "Eliminar conta", save: "Guardar", passed: "Aprovado",
      failed: "Não aprovado", noCerts: "Ainda não tem certificados.",
      noCourses: "Ainda não começou nenhum curso.", profile: "Perfil",
      language: "Idioma", hello: "Olá, {name}",
      lessons: "{n} lições concluídas", date: "Data", programme: "Programa",
      level: "Nível", score: "Pontuação", issued: "Emitido em", expiry: "Válido até",
      status: "Estado", result: "Resultado", code: "Código", kind: "Tipo",
      examPractice: "Exame de prática", examOfficial: "Exame oficial",
      sendReset: "Enviar ligação de redefinição",
      forgotSent: "Se existir uma conta com este e-mail, enviámos uma ligação para redefinir a palavra-passe.",
      savedMsg: "Guardado.", pwChanged: "A sua palavra-passe foi alterada.",
      claimOk: "Certificado adicionado à sua conta.",
      delWarn: "Eliminar a conta é permanente. O seu perfil, progresso e histórico de exames serão apagados e não poderão ser recuperados.",
      delStep2: "Compreendo — eliminar a minha conta permanentemente",
      cancel: "Cancelar", loading: "A carregar…", loginRegister: "Entrar / Registar-se",
      noAttempts: "Ainda não há tentativas de exame.", memberSince: "Membro desde",
      claimIntro: "Introduza o código do certificado e o e-mail usado no exame.",
      deletedMsg: "A sua conta foi eliminada.",
      resetDone: "A palavra-passe foi redefinida. Inicie sessão.",
      forgotIntro: "Introduza o seu e-mail e enviaremos uma ligação para redefinir a palavra-passe.",
      resetIntro: "Escolha uma nova palavra-passe para a sua conta.",
      err_email_taken: "Este e-mail já tem uma conta. Inicie sessão.",
      err_invalid_credentials: "E-mail ou palavra-passe incorretos.",
      err_weak_password: "Esta palavra-passe é demasiado fraca. Escolha uma mais longa.",
      err_bad_password: "Esta palavra-passe não é aceitável. Escolha outra.",
      err_cert_not_found: "Certificado não encontrado. Verifique o código.",
      err_cert_name_mismatch: "Este certificado não corresponde ao e-mail indicado.",
      err_cert_already_claimed: "Este certificado já está numa conta.",
      err_rate_limited: "Demasiadas tentativas. Aguarde um pouco e tente novamente.",
      err_generic: "Algo correu mal. Tente novamente.",
      err_invalid_email: "Introduza um e-mail válido.",
      err_invalid_token: "Esta ligação é inválida ou expirou. Peça uma nova.",
      err_wrong_password: "A palavra-passe introduzida está incorreta.",
      orWord: "ou",
      err_google_invalid: "Não foi possível entrar com o Google. Tente novamente ou use e-mail e senha.",
      err_google_not_configured: "O login com o Google ainda não está disponível. Use e-mail e senha.",
      err_google_mismatch: "Este e-mail já está vinculado a outra conta do Google. Use e-mail e senha."
    },
    ru: {
      login: "Войти", register: "Зарегистрироваться", logout: "Выйти",
      forgot: "Забыли пароль?", reset: "Сбросить пароль",
      myAccount: "Мой аккаунт", name: "Полное имя", email: "Электронная почта",
      password: "Пароль", curPw: "Текущий пароль", newPw: "Новый пароль",
      create: "Создать аккаунт", courses: "Мои курсы",
      cont: "Продолжить обучение", history: "История экзаменов",
      certs: "Мои сертификаты", view: "Посмотреть сертификат", verify: "Проверить",
      print: "Распечатать сертификат", claim: "Добавить сертификат в мой аккаунт",
      certCode: "Код сертификата", changePw: "Изменить пароль",
      del: "Удалить аккаунт", save: "Сохранить", passed: "Сдано",
      failed: "Не сдано", noCerts: "У вас пока нет сертификатов.",
      noCourses: "Вы пока не начали ни одного курса.", profile: "Профиль",
      language: "Язык", hello: "Здравствуйте, {name}",
      lessons: "Завершено уроков: {n}", date: "Дата", programme: "Программа",
      level: "Уровень", score: "Балл", issued: "Выдан", expiry: "Действителен до",
      status: "Статус", result: "Результат", code: "Код", kind: "Тип",
      examPractice: "Пробный экзамен", examOfficial: "Официальный экзамен",
      sendReset: "Отправить ссылку для сброса",
      forgotSent: "Если аккаунт с этой почтой существует, мы отправили ссылку для сброса пароля.",
      savedMsg: "Сохранено.", pwChanged: "Ваш пароль изменён.",
      claimOk: "Сертификат добавлен в ваш аккаунт.",
      delWarn: "Удаление аккаунта необратимо. Ваш профиль, прогресс и история экзаменов будут удалены без возможности восстановления.",
      delStep2: "Я понимаю — удалить мой аккаунт навсегда",
      cancel: "Отмена", loading: "Загрузка…", loginRegister: "Войти / Зарегистрироваться",
      noAttempts: "Попыток экзамена пока нет.", memberSince: "Участник с",
      claimIntro: "Введите код сертификата и электронную почту, использованную на экзамене.",
      deletedMsg: "Ваш аккаунт удалён.",
      resetDone: "Пароль сброшен. Пожалуйста, войдите.",
      forgotIntro: "Введите вашу почту, и мы отправим ссылку для сброса пароля.",
      resetIntro: "Выберите новый пароль для вашего аккаунта.",
      err_email_taken: "Для этой почты уже есть аккаунт. Пожалуйста, войдите.",
      err_invalid_credentials: "Почта или пароль неверны.",
      err_weak_password: "Этот пароль слишком слабый. Выберите пароль длиннее.",
      err_bad_password: "Этот пароль неприемлем. Выберите другой пароль.",
      err_cert_not_found: "Сертификат не найден. Проверьте код.",
      err_cert_name_mismatch: "Этот сертификат не соответствует указанной почте.",
      err_cert_already_claimed: "Этот сертификат уже добавлен в аккаунт.",
      err_rate_limited: "Слишком много попыток. Подождите немного и попробуйте снова.",
      err_generic: "Что-то пошло не так. Попробуйте снова.",
      err_invalid_email: "Введите действительный адрес электронной почты.",
      err_invalid_token: "Ссылка недействительна или истекла. Запросите новую.",
      err_wrong_password: "Введённый пароль неверен.",
      orWord: "или",
      err_google_invalid: "Не удалось войти через Google. Попробуйте ещё раз или используйте электронную почту и пароль.",
      err_google_not_configured: "Вход через Google пока недоступен. Используйте электронную почту и пароль.",
      err_google_mismatch: "Эта электронная почта уже связана с другим аккаунтом Google. Используйте электронную почту и пароль."
    },
    ur: {
      login: "لاگ ان کریں", register: "رجسٹر کریں", logout: "لاگ آؤٹ کریں",
      forgot: "پاس ورڈ بھول گئے؟", reset: "پاس ورڈ دوبارہ ترتیب دیں",
      myAccount: "میرا اکاؤنٹ", name: "پورا نام", email: "ای میل",
      password: "پاس ورڈ", curPw: "موجودہ پاس ورڈ", newPw: "نیا پاس ورڈ",
      create: "اکاؤنٹ بنائیں", courses: "میرے کورسز",
      cont: "سیکھنا جاری رکھیں", history: "امتحان کی تاریخ",
      certs: "میرے سرٹیفکیٹ", view: "سرٹیفکیٹ دیکھیں", verify: "تصدیق کریں",
      print: "سرٹیفکیٹ چھاپیں", claim: "سرٹیفکیٹ میرے اکاؤنٹ میں شامل کریں",
      certCode: "سرٹیفکیٹ کوڈ", changePw: "پاس ورڈ بدلیں",
      del: "اکاؤنٹ حذف کریں", save: "محفوظ کریں", passed: "کامیاب",
      failed: "کامیاب نہیں", noCerts: "ابھی آپ کے پاس کوئی سرٹیفکیٹ نہیں ہے۔",
      noCourses: "آپ نے ابھی کوئی کورس شروع نہیں کیا۔", profile: "پروفائل",
      language: "زبان", hello: "السلام علیکم، {name}",
      lessons: "{n} اسباق مکمل کیے", date: "تاریخ", programme: "پروگرام",
      level: "سطح", score: "نمبر", issued: "جاری کیا گیا", expiry: "میعاد ختم",
      status: "حالت", result: "نتیجہ", code: "کوڈ", kind: "قسم",
      examPractice: "مشقی امتحان", examOfficial: "سرکاری امتحان",
      sendReset: "دوبارہ ترتیب کا لنک بھیجیں",
      forgotSent: "اگر اس ای میل سے اکاؤنٹ موجود ہے تو ہم نے پاس ورڈ دوبارہ ترتیب دینے کا لنک بھیج دیا ہے۔",
      savedMsg: "محفوظ ہو گیا۔", pwChanged: "آپ کا پاس ورڈ بدل دیا گیا ہے۔",
      claimOk: "سرٹیفکیٹ آپ کے اکاؤنٹ میں شامل ہو گیا ہے۔",
      delWarn: "اکاؤنٹ حذف کرنا مستقل ہے۔ آپ کی پروفائل، پیش رفت اور امتحان کی تاریخ حذف ہو جائے گی اور واپس نہیں ملے گی۔",
      delStep2: "میں سمجھتا/سمجھتی ہوں — میرا اکاؤنٹ مستقل حذف کریں",
      cancel: "منسوخ کریں", loading: "لوڈ ہو رہا ہے…", loginRegister: "لاگ ان / رجسٹر",
      noAttempts: "ابھی امتحان کی کوئی کوشش نہیں ہے۔", memberSince: "رکنیت کا آغاز",
      claimIntro: "سرٹیفکیٹ کوڈ اور امتحان میں استعمال شدہ ای میل درج کریں۔",
      deletedMsg: "آپ کا اکاؤنٹ حذف کر دیا گیا ہے۔",
      resetDone: "پاس ورڈ دوبارہ ترتیب ہو گیا ہے۔ براہ کرم لاگ ان کریں۔",
      forgotIntro: "اپنی ای میل درج کریں، ہم پاس ورڈ دوبارہ ترتیب دینے کا لنک بھیجیں گے۔",
      resetIntro: "اپنے اکاؤنٹ کے لیے نیا پاس ورڈ منتخب کریں۔",
      err_email_taken: "اس ای میل سے پہلے ہی اکاؤنٹ موجود ہے۔ براہ کرم لاگ ان کریں۔",
      err_invalid_credentials: "ای میل یا پاس ورڈ غلط ہے۔",
      err_weak_password: "یہ پاس ورڈ بہت کمزور ہے۔ براہ کرم لمبا پاس ورڈ منتخب کریں۔",
      err_bad_password: "یہ پاس ورڈ قابل قبول نہیں ہے۔ براہ کرم دوسرا پاس ورڈ منتخب کریں۔",
      err_cert_not_found: "سرٹیفکیٹ نہیں ملا۔ براہ کرم کوڈ چیک کریں۔",
      err_cert_name_mismatch: "یہ سرٹیفکیٹ دی گئی ای میل سے میل نہیں کھاتا۔",
      err_cert_already_claimed: "یہ سرٹیفکیٹ پہلے سے کسی اکاؤنٹ میں ہے۔",
      err_rate_limited: "بہت زیادہ کوششیں ہو گئیں۔ کچھ دیر بعد دوبارہ کوشش کریں۔",
      err_generic: "کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔",
      err_invalid_email: "براہ کرم درست ای میل پتہ درج کریں۔",
      err_invalid_token: "یہ لنک غلط ہے یا اس کی میعاد ختم ہو گئی ہے۔ نیا لنک طلب کریں۔",
      err_wrong_password: "آپ نے جو پاس ورڈ درج کیا وہ غلط ہے۔",
      orWord: "یا",
      err_google_invalid: "Google سے سائن ان ناکام رہا۔ دوبارہ کوشش کریں یا ای میل اور پاس ورڈ استعمال کریں۔",
      err_google_not_configured: "Google سے سائن ان ابھی دستیاب نہیں ہے۔ ای میل اور پاس ورڈ استعمال کریں۔",
      err_google_mismatch: "یہ ای میل پہلے ہی کسی دوسرے Google اکاؤنٹ سے منسلک ہے۔ ای میل اور پاس ورڈ استعمال کریں۔"
    },
    id: {
      login: "Masuk", register: "Daftar", logout: "Keluar",
      forgot: "Lupa kata sandi?", reset: "Atur ulang kata sandi",
      myAccount: "Akun saya", name: "Nama lengkap", email: "Email",
      password: "Kata sandi", curPw: "Kata sandi saat ini", newPw: "Kata sandi baru",
      create: "Buat akun", courses: "Kursus saya",
      cont: "Lanjut belajar", history: "Riwayat ujian",
      certs: "Sertifikat saya", view: "Lihat sertifikat", verify: "Verifikasi",
      print: "Cetak sertifikat", claim: "Tambahkan sertifikat ke akun saya",
      certCode: "Kode sertifikat", changePw: "Ubah kata sandi",
      del: "Hapus akun", save: "Simpan", passed: "Lulus",
      failed: "Tidak lulus", noCerts: "Anda belum memiliki sertifikat.",
      noCourses: "Anda belum memulai kursus apa pun.", profile: "Profil",
      language: "Bahasa", hello: "Halo, {name}",
      lessons: "{n} pelajaran selesai", date: "Tanggal", programme: "Program",
      level: "Tingkat", score: "Nilai", issued: "Diterbitkan", expiry: "Berlaku hingga",
      status: "Status", result: "Hasil", code: "Kode", kind: "Jenis",
      examPractice: "Ujian latihan", examOfficial: "Ujian resmi",
      sendReset: "Kirim tautan atur ulang",
      forgotSent: "Jika akun dengan email ini ada, kami telah mengirim tautan atur ulang kata sandi.",
      savedMsg: "Tersimpan.", pwChanged: "Kata sandi Anda telah diubah.",
      claimOk: "Sertifikat ditambahkan ke akun Anda.",
      delWarn: "Menghapus akun bersifat permanen. Profil, kemajuan, dan riwayat ujian Anda akan dihapus dan tidak dapat dipulihkan.",
      delStep2: "Saya mengerti — hapus akun saya secara permanen",
      cancel: "Batal", loading: "Memuat…", loginRegister: "Masuk / Daftar",
      noAttempts: "Belum ada percobaan ujian.", memberSince: "Anggota sejak",
      claimIntro: "Masukkan kode sertifikat dan email yang digunakan saat ujian.",
      deletedMsg: "Akun Anda telah dihapus.",
      resetDone: "Kata sandi telah diatur ulang. Silakan masuk.",
      forgotIntro: "Masukkan email Anda dan kami akan mengirim tautan untuk mengatur ulang kata sandi.",
      resetIntro: "Pilih kata sandi baru untuk akun Anda.",
      err_email_taken: "Email ini sudah memiliki akun. Silakan masuk.",
      err_invalid_credentials: "Email atau kata sandi salah.",
      err_weak_password: "Kata sandi ini terlalu lemah. Pilih kata sandi yang lebih panjang.",
      err_bad_password: "Kata sandi ini tidak dapat diterima. Pilih kata sandi lain.",
      err_cert_not_found: "Sertifikat tidak ditemukan. Periksa kodenya.",
      err_cert_name_mismatch: "Sertifikat ini tidak cocok dengan email yang diberikan.",
      err_cert_already_claimed: "Sertifikat ini sudah ada di sebuah akun.",
      err_rate_limited: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
      err_generic: "Terjadi kesalahan. Silakan coba lagi.",
      err_invalid_email: "Masukkan alamat email yang valid.",
      err_invalid_token: "Tautan ini tidak valid atau telah kedaluwarsa. Minta tautan baru.",
      err_wrong_password: "Kata sandi yang Anda masukkan salah.",
      orWord: "atau",
      err_google_invalid: "Masuk dengan Google gagal. Silakan coba lagi atau gunakan email dan kata sandi.",
      err_google_not_configured: "Masuk dengan Google belum tersedia. Silakan gunakan email dan kata sandi.",
      err_google_mismatch: "Email ini sudah terhubung ke akun Google lain. Silakan gunakan email dan kata sandi."
    }
  };

  /* ---------- language / prefix ---------- */
  var root = document.getElementById("lfg-account");
  function validLang(x) {
    x = String(x || "").toLowerCase().slice(0, 2);
    return LANGS.indexOf(x) > -1 ? x : null;
  }
  var lang = (root && validLang(root.getAttribute("data-lang"))) ||
    validLang(document.documentElement.lang) ||
    validLang(location.pathname.split("/")[1]) || "en";
  var pathLang = validLang(location.pathname.split("/")[1]);
  var prefix = (pathLang && pathLang !== "en") ? "/" + pathLang
    : (lang !== "en" ? "/" + lang : "");
  function t(key) {
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }
  function tf(key, vars) {
    var s = t(key);
    Object.keys(vars || {}).forEach(function (k) {
      s = s.split("{" + k + "}").join(String(vars[k]));
    });
    return s;
  }

  /* ---------- small DOM helpers (textContent only) ---------- */
  var uid = 0;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = String(text);
    return n;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) {
      if (arguments[i]) parent.appendChild(arguments[i]);
    }
    return parent;
  }
  function inp(type, name, autocomplete) {
    var i = document.createElement("input");
    i.type = type; i.name = name; i.required = true;
    if (autocomplete) i.autocomplete = autocomplete;
    if (type === "email") {
      i.inputMode = "email"; i.autocapitalize = "none"; i.spellcheck = false;
    }
    return i;
  }
  function field(labelText, input) {
    var wrap = el("p", "lfg-account-field");
    var lab = el("label", null, labelText);
    input.id = "lfg-ac-" + (++uid);
    lab.htmlFor = input.id;
    return add(wrap, lab, input);
  }
  function submitBtn(text, cls) {
    var b = el("button", "lfg-account-btn " + (cls || "is-primary"), text);
    b.type = "submit";
    return b;
  }
  function actionBtn(text, cls) {
    var b = el("button", "lfg-account-btn " + (cls || "is-secondary"), text);
    b.type = "button";
    return b;
  }
  function linkBtn(text, href, cls) {
    var a = el("a", "lfg-account-btn " + (cls || "is-secondary"), text);
    a.href = href;
    return a;
  }
  function msgBox() {
    var m = el("p", "lfg-account-msg");
    m.hidden = true;
    return m;
  }
  function showMsg(box, text, type) {
    if (!box) return;
    box.className = "lfg-account-msg is-" + (type || "error");
    box.setAttribute("role", type === "ok" ? "status" : "alert");
    box.textContent = text;
    box.hidden = false;
  }
  function setBusy(form, busy) {
    form.setAttribute("aria-busy", busy ? "true" : "false");
    form.querySelectorAll("button[type=submit]").forEach(function (b) {
      b.disabled = busy;
    });
  }
  function onSubmit(form, msg, fn) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (form.getAttribute("aria-busy") === "true") return;
      setBusy(form, true);
      Promise.resolve().then(fn).catch(function (err) {
        showMsg(msg, errorText(err), "error");
      }).then(function () { setBusy(form, false); });
    });
  }
  function fmtDate(v) {
    if (v == null || v === "") return "";
    var s = String(v);
    var d = new Date(s.length <= 10 ? s + "T00:00:00Z" : s);
    if (isNaN(d.getTime())) return s;
    try {
      return new Intl.DateTimeFormat(lang, {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
      }).format(d);
    } catch (e) { return s; }
  }
  function safePath(p) {
    return typeof p === "string" && p.charAt(0) === "/" &&
      p.charAt(1) !== "/" && !/[\s"'<>\\]/.test(p);
  }

  /* ---------- API ---------- */
  var ERR_ALIAS = {
    email_exists: "email_taken", already_registered: "email_taken",
    invalid_login: "invalid_credentials",
    too_many_requests: "rate_limited",
    token_expired: "invalid_token", expired_token: "invalid_token",
    reset_token_invalid: "invalid_token",
    current_password_incorrect: "wrong_password",
    incorrect_password: "wrong_password"
  };
  function errorText(err) {
    var code = typeof err === "string" ? err : "";
    code = ERR_ALIAS[code] || code;
    var key = "err_" + code;
    return I18N[lang][key] || I18N.en[key] || t("err_generic");
  }
  function api(payload) {
    return fetch("/api/account", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-LFG-Account": "1"
      },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (j) {
        if (!r.ok || !j || j.error) throw (j && j.error) || "generic";
        return j;
      });
    });
  }

  /* ---------- subnav account link ---------- */
  function updateSubnav(loggedIn) {
    var nav = document.querySelector(".academy-subnav");
    if (!nav) return;
    var href = prefix + "/academy/dashboard/";
    var label = loggedIn ? t("myAccount") : t("loginRegister");
    var ours = nav.querySelector("a[data-lfg-account-link]");
    if (ours) { ours.textContent = label; ours.href = href; return; }
    var links = nav.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var p = links[i].pathname || links[i].getAttribute("href") || "";
      if (/(^|\/)academy\/dashboard\/?([?#].*)?$/.test(p)) return; /* already there */
    }
    var a = el("a", null, label);
    a.href = href;
    a.setAttribute("data-lfg-account-link", "1");
    var item = a;
    if (nav.tagName === "UL" || nav.tagName === "OL") {
      item = el("li", "lfg-account-nav");
      item.appendChild(a);
    }
    nav.insertBefore(item, nav.firstChild);
  }

  /* ---------- progress sync (localStorage <-> server) ---------- */
  var synced = false;
  function normEntry(v) {
    var done = [];
    /* Module ticks count only when server-verified (module check
       passed); the server mirrors verified into done. A local
       self-declared done list is never merged in (31/12/2026). */
    var src = v && Array.isArray(v.verified) ? v.verified
      : (v && Array.isArray(v.done) ? v.done : []);
    if (src) {
      src.forEach(function (x) {
        x = Number(x);
        if (isFinite(x) && x >= 0 && done.indexOf(x) === -1) done.push(x);
      });
    }
    done.sort(function (a, b) { return a - b; });
    return {
      done: done,
      practice: !!(v && v.practice),
      official: !!(v && v.official)
    };
  }
  function readLocal() {
    var out = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf("lfg-journey:") !== 0) continue;
        var path = k.slice("lfg-journey:".length);
        if (!safePath(path)) continue;
        try { out[path] = JSON.parse(localStorage.getItem(k) || "{}") || {}; }
        catch (e) { out[path] = {}; }
      }
    } catch (e) { /* storage unavailable: server progress only */ }
    return out;
  }
  function syncProgress(serverProgress) {
    var server = {};
    if (serverProgress && typeof serverProgress === "object") {
      Object.keys(serverProgress).forEach(function (p) {
        if (safePath(p)) server[p] = normEntry(serverProgress[p]);
      });
    }
    var local = readLocal();
    var merged = {};
    Object.keys(server).forEach(function (p) {
      merged[p] = {
        done: server[p].done.slice(),
        practice: server[p].practice,
        official: server[p].official
      };
    });
    Object.keys(local).forEach(function (p) {
      var l = normEntry(local[p]);
      if (!merged[p]) {
        /* No server entry: no verified ticks, whatever local says. */
        merged[p] = { done: [], practice: l.practice, official: l.official };
        return;
      }
      var m = merged[p];
      m.practice = m.practice || l.practice;
      m.official = m.official || l.official;
    });
    /* write the merged state back, keeping extra local fields
       (e.g. portfolio) that the server shape does not carry */
    try {
      Object.keys(merged).forEach(function (p) {
        var cur = local[p] && typeof local[p] === "object" ? local[p] : {};
        cur.done = merged[p].done;
        cur.practice = merged[p].practice;
        cur.official = merged[p].official;
        localStorage.setItem("lfg-journey:" + p, JSON.stringify(cur));
      });
    } catch (e) { /* ignore: progress still shown from memory */ }
    if (!synced && JSON.stringify(merged) !== JSON.stringify(server)) {
      synced = true;
      api({ action: "progress_save", progress: merged }).catch(function () {
        synced = false; /* retry on the next account render */
      });
    } else {
      synced = true;
    }
    return merged;
  }

  /* ---------- shared state / refresh ---------- */
  var meData = null;
  function afterAuth(resp, notice) {
    if (resp && resp.logged_in && resp.account) {
      meData = resp;
      updateSubnav(true);
      renderAccount(true, notice);
      return Promise.resolve();
    }
    var tries = 0;
    function attempt() {
      return api({ action: "me" }).then(function (me) {
        if (!me.logged_in && tries++ < 6)
          return new Promise(function (res) { setTimeout(res, 2500); }).then(attempt);
        meData = me;
        updateSubnav(!!me.logged_in);
        if (me.logged_in) renderAccount(true, notice);
        else renderAuth("login", notice || t("err_generic"), notice ? "ok" : "error");
      });
    }
    return attempt();
  }
  function refreshAccount(focus, notice) {
    return api({ action: "me" }).then(function (me) {
      meData = me;
      updateSubnav(!!me.logged_in);
      if (me.logged_in) renderAccount(!!focus, notice);
      else renderAuth("login");
    });
  }


  /* ---------- Sign in with Google (Google Identity Services) ----------
     The button renders only when the server reports a configured
     client ID (action google_config); otherwise it stays hidden and
     email/password is the only path. The ID token is verified
     server-side; the browser never decides who the learner is. */
  var googleConfigPromise = null;
  var googleScriptPromise = null;
  var googleInitClientId = null;
  var googleMsgBox = null;
  function loadGoogleConfig() {
    if (!googleConfigPromise) {
      googleConfigPromise = api({ action: "google_config" })
        .then(function (j) {
          var id = j && j.client_id;
          return (typeof id === "string" &&
            /^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(id))
            ? id : null;
        })
        .catch(function () { return null; });
    }
    return googleConfigPromise;
  }
  function loadGoogleScript() {
    if (!googleScriptPromise) {
      googleScriptPromise = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    return googleScriptPromise;
  }
  function onGoogleCredential(resp) {
    if (!resp || !resp.credential) {
      showMsg(googleMsgBox, t("err_google_invalid"), "error");
      return;
    }
    api({ action: "google_login", credential: resp.credential, lang: lang })
      .then(afterAuth)
      .catch(function (err) {
        showMsg(googleMsgBox, errorText(err), "error");
      });
  }
  function googleBlock() {
    var wrap = el("div", "lfg-account-google");
    wrap.hidden = true;
    var btn = el("div", "lfg-account-google-btn");
    wrap.appendChild(btn);
    var divider = el("p", "lfg-account-or", t("orWord"));
    divider.hidden = true;
    loadGoogleConfig().then(function (clientId) {
      if (!clientId || !wrap.isConnected) return;
      return loadGoogleScript().then(function () {
        if (!wrap.isConnected || !window.google || !google.accounts ||
            !google.accounts.id) return;
        if (googleInitClientId !== clientId) {
          google.accounts.id.initialize({
            client_id: clientId,
            callback: onGoogleCredential,
            ux_mode: "popup",
            auto_select: false,
            itp_support: true
          });
          googleInitClientId = clientId;
        }
        var w = Math.min(400, Math.max(240,
          ((root && root.clientWidth) || 360) - 72));
        google.accounts.id.renderButton(btn, {
          type: "standard", theme: "outline", size: "large",
          text: "signin_with", shape: "rectangular",
          logo_alignment: "left", width: w, locale: lang
        });
        wrap.hidden = false;
        divider.hidden = false;
      });
    }).catch(function () { /* GIS unavailable: email/password stays */ });
    return [wrap, divider];
  }

  /* ---------- logged-out views ---------- */
  function renderAuth(view, notice, noticeType) {
    if (!root) return;
    root.textContent = "";
    var card = el("div", "lfg-account-card lfg-account-auth");
    var h = el("h2", "lfg-account-title", t("myAccount"));
    h.tabIndex = -1;
    add(card, h);

    if (view === "login" || view === "register") {
      var tabs = el("div", "lfg-account-tabs");
      tabs.setAttribute("role", "tablist");
      ["login", "register"].forEach(function (v) {
        var b = el("button", "lfg-account-tab" + (v === view ? " is-active" : ""), t(v));
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", v === view ? "true" : "false");
        b.addEventListener("click", function () { renderAuth(v); });
        tabs.appendChild(b);
      });
      card.appendChild(tabs);
    }

    var msg = msgBox();
    googleMsgBox = msg;
    if (view === "login" || view === "register") {
      var gb = googleBlock();
      add(card, gb[0], gb[1]);
    }
    card.appendChild(msg);
    if (notice) showMsg(msg, notice, noticeType || "ok");

    if (view === "register") {
      var rf = el("form", "lfg-account-form");
      var rName = inp("text", "name", "name");
      var rEmail = inp("email", "email", "email");
      var rPw = inp("password", "password", "new-password");
      add(rf, field(t("name"), rName), field(t("email"), rEmail),
        field(t("password"), rPw), submitBtn(t("create")));
      onSubmit(rf, msg, function () {
        return api({
          action: "register", name: rName.value.trim(),
          email: rEmail.value.trim(), password: rPw.value, lang: lang
        }).then(afterAuth);
      });
      card.appendChild(rf);
    } else if (view === "forgot") {
      var fh = el("h3", null, t("forgot"));
      var fi = el("p", "lfg-account-intro", t("forgotIntro"));
      var ff = el("form", "lfg-account-form");
      var fEmail = inp("email", "email", "email");
      add(ff, field(t("email"), fEmail), submitBtn(t("sendReset")));
      onSubmit(ff, msg, function () {
        return api({ action: "forgot", email: fEmail.value.trim(), lang: lang })
          .then(function () { showMsg(msg, t("forgotSent"), "ok"); ff.reset(); });
      });
      add(card, fh, fi, ff, backLink());
    } else if (view === "reset") {
      var rh = el("h3", null, t("reset"));
      var ri = el("p", "lfg-account-intro", t("resetIntro"));
      var pf = el("form", "lfg-account-form");
      var pPw = inp("password", "password", "new-password");
      add(pf, field(t("newPw"), pPw), submitBtn(t("reset")));
      onSubmit(pf, msg, function () {
        var token = new URLSearchParams(location.search).get("reset") || "";
        return api({ action: "reset", token: token, password: pPw.value })
          .then(function (resp) {
            clearResetParam();
            return afterAuth(resp, t("resetDone"));
          });
      });
      add(card, rh, ri, pf, backLink());
    } else {
      var lf = el("form", "lfg-account-form");
      var lEmail = inp("email", "email", "email");
      var lPw = inp("password", "password", "current-password");
      add(lf, field(t("email"), lEmail), field(t("password"), lPw),
        submitBtn(t("login")));
      onSubmit(lf, msg, function () {
        return api({
          action: "login", email: lEmail.value.trim(), password: lPw.value
        }).then(afterAuth);
      });
      var forgotBtn = el("button", "lfg-account-textlink", t("forgot"));
      forgotBtn.type = "button";
      forgotBtn.addEventListener("click", function () { renderAuth("forgot"); });
      var fp = el("p", "lfg-account-alt");
      fp.appendChild(forgotBtn);
      add(card, lf, fp);
    }
    root.appendChild(card);
  }
  function backLink() {
    var p = el("p", "lfg-account-alt");
    var b = el("button", "lfg-account-textlink", "← " + t("login"));
    b.type = "button";
    b.addEventListener("click", function () { renderAuth("login"); });
    p.appendChild(b);
    return p;
  }
  function clearResetParam() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete("reset");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch (e) { /* older browser: leave the URL as is */ }
  }

  /* ---------- logged-in view ---------- */
  function sectionCard(title) {
    var card = el("section", "lfg-account-card");
    card.appendChild(el("h3", "lfg-account-h", title));
    return card;
  }
  function detailRow(dl, label, value) {
    if (value == null || value === "") return;
    add(dl, el("dt", null, label), el("dd", null, value));
  }
  function renderAccount(focus, notice) {
    if (!root || !meData || !meData.account) return;
    var account = meData.account;
    var progress = syncProgress(meData.progress);
    root.textContent = "";

    /* greeting + logout */
    var head = el("div", "lfg-account-card lfg-account-head");
    var h = el("h2", "lfg-account-title",
      tf("hello", { name: account.name || account.email || "" }));
    h.tabIndex = -1;
    var sub = el("p", "lfg-account-sub", account.email || "");
    if (account.created) {
      sub.textContent += (sub.textContent ? " · " : "") +
        t("memberSince") + " " + fmtDate(account.created);
    }
    var logoutBtn = actionBtn(t("logout"));
    logoutBtn.addEventListener("click", function () {
      logoutBtn.disabled = true;
      api({ action: "logout" }).catch(function () { return null; })
        .then(function () {
          meData = null; synced = false;
          updateSubnav(false);
          renderAuth("login");
        });
    });
    var headText = el("div", "lfg-account-head-text");
    add(headText, h, sub);
    add(head, headText, logoutBtn);
    root.appendChild(head);
    if (notice) {
      var noticeBox = msgBox();
      showMsg(noticeBox, notice, "ok");
      root.appendChild(noticeBox);
    }

    /* profile */
    var profile = sectionCard(t("profile"));
    var pMsg = msgBox();
    var pForm = el("form", "lfg-account-form");
    var pName = inp("text", "name", "name");
    pName.value = account.name || "";
    var pEmail = inp("email", "email", "email");
    pEmail.value = account.email || "";
    pEmail.readOnly = true;
    pEmail.required = false;
    var pLang = document.createElement("select");
    pLang.name = "lang";
    LANGS.forEach(function (code) {
      var o = el("option", null, LANG_NAMES[code]);
      o.value = code;
      if (code === (validLang(account.lang) || lang)) o.selected = true;
      pLang.appendChild(o);
    });
    add(pForm, field(t("name"), pName), field(t("email"), pEmail),
      field(t("language"), pLang), submitBtn(t("save")));
    onSubmit(pForm, pMsg, function () {
      return api({
        action: "update_profile",
        name: pName.value.trim(), lang: pLang.value
      }).then(function () {
        account.name = pName.value.trim();
        account.lang = pLang.value;
        h.textContent = tf("hello", { name: account.name || account.email || "" });
        showMsg(pMsg, t("savedMsg"), "ok");
      });
    });
    add(profile, pMsg, pForm);
    root.appendChild(profile);

    /* courses in progress */
    var courses = sectionCard(t("courses"));
    var paths = Object.keys(progress).filter(function (p) {
      var e = progress[p];
      return e.done.length || e.practice || e.official;
    }).sort();
    if (!paths.length) {
      courses.appendChild(el("p", "lfg-account-empty", t("noCourses")));
    } else {
      var list = el("ul", "lfg-account-courses");
      paths.forEach(function (p) {
        var e = progress[p];
        var li = el("li", "lfg-account-course");
        var segs = p.split("/").filter(function (s) { return s; });
        var last = segs.length ? segs[segs.length - 1] : p;
        var title = last.replace(/[-_]+/g, " ");
        title = title.charAt(0).toUpperCase() + title.slice(1);
        var info = el("div", "lfg-account-course-info");
        add(info, el("p", "lfg-account-course-title", title),
          el("p", "lfg-account-course-path", p),
          el("p", "lfg-account-course-meta",
            tf("lessons", { n: e.done.length }) +
            (e.practice ? " · ✓ " + t("examPractice") : "") +
            (e.official ? " · ✓ " + t("examOfficial") : "")));
        add(li, info, linkBtn(t("cont"), p, "is-primary"));
        list.appendChild(li);
      });
      courses.appendChild(list);
    }
    root.appendChild(courses);

    /* exam history */
    var historyCard = sectionCard(t("history"));
    var attempts = Array.isArray(meData.attempts) ? meData.attempts : [];
    if (!attempts.length) {
      historyCard.appendChild(el("p", "lfg-account-empty", t("noAttempts")));
    } else {
      var wrap = el("div", "lfg-account-table-wrap");
      var table = el("table", "lfg-account-table");
      var thead = el("thead");
      var hrow = el("tr");
      [t("date"), t("kind"), t("programme"), t("score"), t("result"), t("code")]
        .forEach(function (label) {
          var th = el("th", null, label);
          th.scope = "col";
          hrow.appendChild(th);
        });
      thead.appendChild(hrow);
      var tbody = el("tbody");
      attempts.forEach(function (a) {
        a = a || {};
        var row = el("tr");
        var kind = a.kind === "practice" ? t("examPractice")
          : a.kind === "official" ? t("examOfficial") : (a.kind || "");
        var res = el("td", a.passed ? "is-pass" : "is-fail",
          a.passed ? t("passed") : t("failed"));
        add(row, el("td", null, fmtDate(a.date)), el("td", null, kind),
          el("td", null, a.programme || ""),
          el("td", null, a.score == null ? "" : a.score), res,
          el("td", "lfg-account-code", a.code || ""));
        tbody.appendChild(row);
      });
      add(table, thead, tbody);
      wrap.appendChild(table);
      historyCard.appendChild(wrap);
    }
    root.appendChild(historyCard);

    /* certificates */
    var certsCard = sectionCard(t("certs"));
    var certs = Array.isArray(meData.certificates) ? meData.certificates : [];
    var viewer = el("div", "lfg-account-cert-viewer");
    viewer.hidden = true;
    if (!certs.length) {
      certsCard.appendChild(el("p", "lfg-account-empty", t("noCerts")));
    } else {
      var grid = el("div", "lfg-account-certs");
      certs.forEach(function (cert) {
        grid.appendChild(certCard(cert || {}, account, viewer));
      });
      certsCard.appendChild(grid);
    }
    root.appendChild(certsCard);
    root.appendChild(viewer);

    /* claim a certificate */
    var claim = sectionCard(t("claim"));
    claim.appendChild(el("p", "lfg-account-intro", t("claimIntro")));
    var cMsg = msgBox();
    var cForm = el("form", "lfg-account-form");
    var cCode = inp("text", "code", "off");
    cCode.autocapitalize = "characters";
    cCode.spellcheck = false;
    var cEmail = inp("email", "email", "email");
    cEmail.value = account.email || "";
    add(cForm, field(t("certCode"), cCode), field(t("email"), cEmail),
      submitBtn(t("claim")));
    onSubmit(cForm, cMsg, function () {
      return api({
        action: "claim_cert",
        code: cCode.value.trim().toUpperCase(),
        email: cEmail.value.trim()
      }).then(function () { return refreshAccount(false, t("claimOk")); });
    });
    add(claim, cMsg, cForm);
    root.appendChild(claim);

    /* change password */
    var change = sectionCard(t("changePw"));
    var wMsg = msgBox();
    var wForm = el("form", "lfg-account-form");
    var wCur = inp("password", "current", "current-password");
    var wNew = inp("password", "next", "new-password");
    if (account.pw_set !== false) wForm.appendChild(field(t("curPw"), wCur));
    add(wForm, field(t("newPw"), wNew), submitBtn(t("changePw")));
    onSubmit(wForm, wMsg, function () {
      return api({
        action: "change_password", current: wCur.value, next: wNew.value
      }).then(function () {
        wForm.reset();
        showMsg(wMsg, t("pwChanged"), "ok");
      });
    });
    add(change, wMsg, wForm);
    root.appendChild(change);

    /* delete account (two steps) */
    var del = sectionCard(t("del"));
    var dMsg = msgBox();
    var dStart = actionBtn(t("del"), "is-danger-outline");
    var dForm = el("form", "lfg-account-form");
    dForm.hidden = true;
    var dPw = inp("password", "password", "current-password");
    var dCancel = actionBtn(t("cancel"));
    var dActions = el("p", "lfg-account-actions");
    add(dActions, submitBtn(t("delStep2"), "is-danger"), dCancel);
    dForm.appendChild(el("p", "lfg-account-warn", t("delWarn")));
    if (account.pw_set !== false)
      dForm.appendChild(field(t("password"), dPw));
    dForm.appendChild(dActions);
    dStart.addEventListener("click", function () {
      dStart.hidden = true;
      dForm.hidden = false;
      if (account.pw_set !== false) dPw.focus();
    });
    dCancel.addEventListener("click", function () {
      dForm.hidden = true;
      dForm.reset();
      dStart.hidden = false;
      dStart.focus();
    });
    onSubmit(dForm, dMsg, function () {
      return api({ action: "delete_account", password: dPw.value })
        .then(function () {
          meData = null; synced = false;
          updateSubnav(false);
          renderAuth("login", t("deletedMsg"), "ok");
        });
    });
    add(del, dMsg, dStart, dForm);
    root.appendChild(del);

    if (focus) h.focus();
  }

  function certCard(cert, account, viewer) {
    var card = el("article", "lfg-account-cert");
    /* certificate title stays in English, exactly as issued */
    card.appendChild(el("h4", "lfg-account-cert-title",
      cert.cert_title || cert.programme || cert.code || ""));
    var dl = el("dl", "lfg-account-details");
    detailRow(dl, t("programme"), cert.programme);
    detailRow(dl, t("level"), cert.level);
    detailRow(dl, t("score"), cert.score == null ? "" : cert.score);
    detailRow(dl, t("issued"), fmtDate(cert.date));
    detailRow(dl, t("expiry"), cert.expiry ? fmtDate(cert.expiry) : "—");
    detailRow(dl, t("status"), cert.status);
    detailRow(dl, t("code"), cert.code);
    card.appendChild(dl);

    var code = String(cert.code || "");
    var verifyHref = prefix + "/verify/?code=" + encodeURIComponent(code);
    var actions = el("p", "lfg-account-actions");
    var canRender = typeof window.LFGRenderCertificate === "function";
    if (canRender) {
      var viewBtn = actionBtn(t("view"), "is-primary");
      viewBtn.addEventListener("click", function () {
        renderCertFace(cert, account, viewer);
        scrollToViewer(viewer);
      });
      var printBtn = actionBtn(t("print"));
      printBtn.addEventListener("click", function () {
        renderCertFace(cert, account, viewer);
        printCertFace(viewer);
      });
      add(actions, viewBtn, linkBtn(t("verify"), verifyHref), printBtn);
    } else {
      var printLink = linkBtn(t("print"), verifyHref + "&print=1");
      printLink.target = "_blank";
      printLink.rel = "noopener";
      add(actions, linkBtn(t("view"), verifyHref, "is-primary"),
        linkBtn(t("verify"), verifyHref), printLink);
    }
    card.appendChild(actions);
    return card;
  }
  function renderCertFace(cert, account, viewer) {
    var face = {};
    Object.keys(cert).forEach(function (k) { face[k] = cert[k]; });
    if (!face.name) face.name = account.name || "";
    viewer.hidden = false;
    window.LFGRenderCertificate(viewer, face, t("print"));
  }
  function scrollToViewer(viewer) {
    var reduce = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewer.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }
  function printCertFace(viewer) {
    var imgs = viewer.querySelectorAll("img");
    var waits = [];
    imgs.forEach(function (img) {
      if (!img.complete) {
        waits.push(new Promise(function (resolve) {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        }));
      }
    });
    var timeout = new Promise(function (resolve) {
      setTimeout(resolve, 1000);
    });
    Promise.race([Promise.all(waits), timeout]).then(function () {
      document.body.classList.add("lfg-printing-cert");
      window.print();
      setTimeout(function () {
        document.body.classList.remove("lfg-printing-cert");
      }, 500);
    });
  }

  /* ---------- init ---------- */
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  ready(function () {
    root = document.getElementById("lfg-account");
    var resetToken = new URLSearchParams(location.search).get("reset");
    if (root) {
      root.classList.add("lfg-account");
      if (resetToken) {
        renderAuth("reset");
      } else {
        root.textContent = "";
        root.appendChild(el("p", "lfg-account-loading", t("loading")));
      }
    }
    api({ action: "me" }).then(function (me) {
      meData = me;
      updateSubnav(!!me.logged_in);
      if (!root || resetToken) return;
      if (me.logged_in) renderAccount(false);
      else renderAuth("login");
    }).catch(function () {
      updateSubnav(false);
      if (root && !resetToken) renderAuth("login", t("err_generic"), "error");
    });
  });
})();
