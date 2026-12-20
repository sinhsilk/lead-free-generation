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
  /* QT72zg-i18n 20/12/2026: result strings in 12 languages; translations not yet independently native-reviewed. */
  var I18N = {"vi": {"dofirst": "Làm trước:", "lower_t": "Nguy cơ phơi nhiễm chì thấp hơn", "lower_s": "Ít nguy cơ trong chín nguy cơ này xuất hiện trong câu trả lời của bạn. Đó là tin tốt, nhưng không phải bảo đảm: bài kiểm tra này không loại trừ được chì mà bạn không biết, và không có mức chì nào trong máu trẻ được biết là an toàn. Tiếp tục lau ướt và rửa tay, và hỏi bác sĩ về xét nghiệm chì trong máu bất cứ khi nào bạn lo lắng, nhất là lúc 12 và 24 tháng.", "medium_t": "Nguy cơ phơi nhiễm chì trung bình", "medium_s": "Một số nguồn chì có thể có đã xuất hiện trong câu trả lời của bạn. Làm các bước dưới đây, bắt đầu từ hôm nay, và hỏi bác sĩ hoặc cơ sở y tế của trẻ về xét nghiệm chì trong máu — nhất là nếu trẻ được 12 hay 24 tháng tuổi. Kết quả này không phải chẩn đoán; chỉ xét nghiệm máu mới cho biết mức chì trong máu của trẻ.", "higher_t": "Nguy cơ phơi nhiễm chì cao hơn", "higher_s": "Nhiều nguồn chì có thể có đã xuất hiện trong câu trả lời của bạn. Bắt đầu các bước dưới đây hôm nay, và sớm hỏi bác sĩ hoặc cơ sở y tế của trẻ về xét nghiệm chì trong máu. Kết quả này không phải chẩn đoán và không có nghĩa trẻ đã bị hại; chỉ xét nghiệm máu mới cho biết mức chì trong máu của trẻ, và mọi điều trị là quyết định của bác sĩ.", "answered": " Bạn trả lời có cho {yes} câu và không biết cho {unknown} trong {total} câu hỏi{left}.", "left": " ({n} câu chưa trả lời)", "steps": "Các bước đầu tiên của bạn", "saved_in": "Đã lưu trên thiết bị này. Tiến độ kiểm tra của bạn đồng bộ với tài khoản học viên; câu trả lời vẫn ở trên thiết bị này.", "saved_out": "Chỉ lưu trên thiết bị này. Tạo tài khoản học viên miễn phí và đăng nhập nếu bạn muốn tiến độ kiểm tra đồng bộ với tài khoản; dù sao câu trả lời vẫn ở trên thiết bị này.", "restored": "Đây là kết quả đã lưu trên thiết bị này{date}. Đổi bất kỳ câu trả lời nào và bấm “Xem kết quả của tôi” để cập nhật.", "restored_date": " vào ngày {date}"}, "es": {"dofirst": "Haga primero:", "lower_t": "Riesgo de exposición al plomo más bajo", "lower_s": "Aparecieron menos de estos nueve riesgos en sus respuestas. Es una buena noticia, pero no una garantía: esta comprobación no puede descartar plomo que usted no conoce, y no se conoce ningún nivel seguro de plomo en la sangre de un niño. Siga con la limpieza húmeda y el lavado de manos, y pregunte a un médico por un análisis de plomo en sangre si alguna vez le preocupa, sobre todo a los 12 y 24 meses.", "medium_t": "Riesgo de exposición al plomo medio", "medium_s": "Aparecieron varias posibles fuentes de plomo en sus respuestas. Haga los pasos siguientes, empezando hoy, y pregunte al médico o la clínica de su hijo por un análisis de plomo en sangre, sobre todo si su hijo tiene 12 o 24 meses. Este resultado no es un diagnóstico; solo un análisis de sangre puede mostrar el nivel de plomo en sangre de un niño.", "higher_t": "Riesgo de exposición al plomo más alto", "higher_s": "Aparecieron muchas posibles fuentes de plomo en sus respuestas. Empiece hoy los pasos siguientes, y pregunte pronto al médico o la clínica de su hijo por un análisis de plomo en sangre. Este resultado no es un diagnóstico y no significa que su hijo haya sufrido daño; solo un análisis de sangre puede mostrar su nivel de plomo en sangre, y cualquier tratamiento es decisión del médico.", "answered": " Respondió sí a {yes} y no lo sé a {unknown} de {total} preguntas{left}.", "left": " ({n} sin responder todavía)", "steps": "Sus primeros pasos", "saved_in": "Guardado en este dispositivo. El progreso de su comprobación se sincroniza con su cuenta de estudiante; sus respuestas quedan en este dispositivo.", "saved_out": "Guardado solo en este dispositivo. Cree una cuenta gratuita de estudiante e inicie sesión si quiere que el progreso se sincronice con su cuenta; sus respuestas quedan en este dispositivo en cualquier caso.", "restored": "Este es el resultado guardado en este dispositivo{date}. Cambie cualquier respuesta y pulse «Ver mi resultado» para actualizarlo.", "restored_date": " el {date}"}, "fr": {"dofirst": "Faites d'abord :", "lower_t": "Risque d'exposition au plomb plus faible", "lower_s": "Moins de ces neuf risques figuraient dans vos réponses. C'est une bonne nouvelle, mais pas une garantie : cette évaluation ne peut pas exclure un plomb que vous ignorez, et aucun niveau de plomb dans le sang d'un enfant n'est connu comme sûr. Continuez nettoyage humide et lavage des mains, et demandez à un médecin une analyse du plomb dans le sang dès que vous êtes inquiet, surtout à 12 et 24 mois.", "medium_t": "Risque d'exposition au plomb moyen", "medium_s": "Plusieurs sources possibles de plomb figuraient dans vos réponses. Faites les pas ci-dessous, dès aujourd'hui, et demandez au médecin ou à la clinique de votre enfant une analyse du plomb dans le sang — surtout si votre enfant a 12 ou 24 mois. Ce résultat n'est pas un diagnostic ; seule une analyse de sang peut montrer le niveau de plomb dans le sang d'un enfant.", "higher_t": "Risque d'exposition au plomb plus élevé", "higher_s": "Beaucoup de sources possibles de plomb figuraient dans vos réponses. Commencez les pas ci-dessous aujourd'hui, et demandez vite au médecin ou à la clinique de votre enfant une analyse du plomb dans le sang. Ce résultat n'est pas un diagnostic et ne signifie pas que votre enfant a été atteint ; seule une analyse de sang peut montrer son niveau de plomb, et tout traitement relève du médecin.", "answered": " Vous avez répondu oui à {yes} et je ne sais pas à {unknown} sur {total} questions{left}.", "left": " ({n} sans réponse pour l'instant)", "steps": "Vos premiers pas", "saved_in": "Enregistré sur cet appareil. La progression de votre évaluation se synchronise avec votre compte apprenant ; vos réponses restent sur cet appareil.", "saved_out": "Enregistré sur cet appareil seulement. Créez un compte apprenant gratuit et connectez-vous si vous voulez que la progression se synchronise avec votre compte ; vos réponses restent sur cet appareil dans tous les cas.", "restored": "Ceci est le résultat enregistré sur cet appareil{date}. Changez une réponse et appuyez sur « Voir mon résultat » pour le mettre à jour.", "restored_date": " le {date}"}, "pt": {"dofirst": "Faça primeiro:", "lower_t": "Risco de exposição ao chumbo mais baixo", "lower_s": "Menos destes nove riscos apareceram nas suas respostas. É uma boa notícia, mas não uma garantia: esta verificação não pode excluir chumbo que desconhece, e não se conhece nível seguro de chumbo no sangue de uma criança. Continue a limpeza húmida e lavar as mãos, e pergunte a um médico sobre um exame de chumbo no sangue sempre que estiver preocupado, sobretudo aos 12 e 24 meses.", "medium_t": "Risco de exposição ao chumbo médio", "medium_s": "Várias possíveis fontes de chumbo apareceram nas suas respostas. Faça os passos abaixo, a começar hoje, e pergunte ao médico ou à clínica da criança sobre um exame de chumbo no sangue — sobretudo se a criança tiver 12 ou 24 meses. Este resultado não é um diagnóstico; só um exame de sangue pode mostrar o nível de chumbo no sangue de uma criança.", "higher_t": "Risco de exposição ao chumbo mais alto", "higher_s": "Muitas possíveis fontes de chumbo apareceram nas suas respostas. Comece hoje os passos abaixo, e pergunte em breve ao médico ou à clínica da criança sobre um exame de chumbo no sangue. Este resultado não é um diagnóstico e não significa que a criança tenha sido prejudicada; só um exame de sangue pode mostrar o seu nível de chumbo, e qualquer tratamento é decisão do médico.", "answered": " Respondeu sim a {yes} e não sei a {unknown} de {total} perguntas{left}.", "left": " ({n} ainda sem resposta)", "steps": "Os seus primeiros passos", "saved_in": "Guardado neste dispositivo. O progresso da verificação sincroniza com a sua conta de aluno; as respostas ficam neste dispositivo.", "saved_out": "Guardado só neste dispositivo. Crie uma conta gratuita de aluno e inicie sessão se quiser que o progresso sincronize com a sua conta; as respostas ficam neste dispositivo de qualquer forma.", "restored": "Este é o resultado guardado neste dispositivo{date}. Altere qualquer resposta e prima «Ver o meu resultado» para atualizar.", "restored_date": " em {date}"}, "id": {"dofirst": "Lakukan dulu:", "lower_t": "Risiko paparan timbal lebih rendah", "lower_s": "Lebih sedikit dari sembilan risiko ini muncul dalam jawaban Anda. Itu kabar baik, tetapi bukan jaminan: cek ini tidak dapat menyingkirkan timbal yang tidak Anda ketahui, dan tidak ada kadar timbal dalam darah anak yang diketahui aman. Teruskan pembersihan basah dan cuci tangan, dan tanyakan kepada dokter tentang tes timbal darah bila Anda khawatir, terutama pada usia 12 dan 24 bulan.", "medium_t": "Risiko paparan timbal sedang", "medium_s": "Beberapa sumber timbal yang mungkin muncul dalam jawaban Anda. Lakukan langkah di bawah, mulai hari ini, dan tanyakan kepada dokter atau klinik anak Anda tentang tes timbal darah — terutama jika anak Anda berusia 12 atau 24 bulan. Hasil ini bukan diagnosis; hanya tes darah yang dapat menunjukkan kadar timbal darah anak.", "higher_t": "Risiko paparan timbal lebih tinggi", "higher_s": "Banyak sumber timbal yang mungkin muncul dalam jawaban Anda. Mulai langkah di bawah hari ini, dan segera tanyakan kepada dokter atau klinik anak Anda tentang tes timbal darah. Hasil ini bukan diagnosis dan tidak berarti anak Anda telah dirugikan; hanya tes darah yang dapat menunjukkan kadar timbal darahnya, dan pengobatan apa pun adalah keputusan dokter.", "answered": " Anda menjawab ya untuk {yes} dan tidak tahu untuk {unknown} dari {total} pertanyaan{left}.", "left": " ({n} belum dijawab)", "steps": "Langkah pertama Anda", "saved_in": "Tersimpan di perangkat ini. Progres cek Anda tersinkron dengan akun pelajar Anda; jawaban Anda tetap di perangkat ini.", "saved_out": "Hanya tersimpan di perangkat ini. Buat akun pelajar gratis dan masuk jika Anda ingin progres cek tersinkron dengan akun Anda; jawaban Anda tetap di perangkat ini bagaimanapun.", "restored": "Ini hasil yang tersimpan di perangkat ini{date}. Ubah jawaban apa pun dan tekan “Lihat hasil saya” untuk memperbaruinya.", "restored_date": " pada {date}"}, "ru": {"dofirst": "Сделайте сначала:", "lower_t": "Более низкий риск воздействия свинца", "lower_s": "В ваших ответах оказалось меньше этих девяти рисков. Это хорошая новость, но не гарантия: эта проверка не может исключить свинец, о котором вы не знаете, и безопасного уровня свинца в крови ребёнка не известно. Продолжайте влажную уборку и мытьё рук и спрашивайте врача об анализе на свинец в крови, если беспокоитесь, особенно в 12 и 24 месяца.", "medium_t": "Средний риск воздействия свинца", "medium_s": "В ваших ответах оказалось несколько возможных источников свинца. Выполните шаги ниже, начиная с сегодняшнего дня, и спросите врача или клинику ребёнка об анализе на свинец в крови — особенно если ребёнку 12 или 24 месяца. Этот результат не диагноз; только анализ крови может показать уровень свинца в крови ребёнка.", "higher_t": "Более высокий риск воздействия свинца", "higher_s": "В ваших ответах оказалось много возможных источников свинца. Начните шаги ниже сегодня и скоро спросите врача или клинику ребёнка об анализе на свинец в крови. Этот результат не диагноз и не означает, что ребёнку нанесён вред; только анализ крови может показать его уровень свинца, а любое лечение — решение врача.", "answered": " Вы ответили «да» на {yes} и «не знаю» на {unknown} из {total} вопросов{left}.", "left": " ({n} пока без ответа)", "steps": "Ваши первые шаги", "saved_in": "Сохранено на этом устройстве. Прогресс проверки синхронизируется с вашей учётной записью учащегося; ответы остаются на этом устройстве.", "saved_out": "Сохранено только на этом устройстве. Создайте бесплатную учётную запись учащегося и войдите, если хотите, чтобы прогресс синхронизировался с учётной записью; ответы в любом случае остаются на этом устройстве.", "restored": "Это результат, сохранённый на этом устройстве{date}. Измените любой ответ и нажмите «Посмотреть мой результат», чтобы обновить.", "restored_date": " {date}"}, "zh": {"dofirst": "先做：", "lower_t": "铅暴露可能性较低", "lower_s": "您的答案中这九种风险出现得较少。这是好消息，但不是保证：本自查不能排除您不知道的铅，儿童血铅也没有已知的安全水平。继续湿清洁和洗手，担心时向医生询问血铅检测，尤其在 12 和 24 个月时。", "medium_t": "铅暴露可能性中等", "medium_s": "您的答案中出现了几种可能的铅来源。从今天起做下面的步骤，并向孩子的医生或诊所询问血铅检测——尤其当孩子 12 或 24 个月大时。本结果不是诊断；只有血液检测才能显示孩子的血铅水平。", "higher_t": "铅暴露可能性较高", "higher_s": "您的答案中出现了许多可能的铅来源。今天就开始下面的步骤，并尽快向孩子的医生或诊所询问血铅检测。本结果不是诊断，也不意味着孩子已经受害；只有血液检测才能显示孩子的血铅水平，任何治疗由医生决定。", "answered": " 您在 {total} 个问题中回答“是”{yes} 个、“不知道”{unknown} 个{left}。", "left": "（还有 {n} 个未回答）", "steps": "您首先要做的步骤", "saved_in": "已保存在本设备上。您的自查进度与学员账户同步；答案留在本设备上。", "saved_out": "只保存在本设备上。如果您想让自查进度与账户同步，请创建免费学员账户并登录；无论如何答案都留在本设备上。", "restored": "这是保存在本设备上的结果{date}。更改任何答案并按“查看我的结果”即可更新。", "restored_date": "（{date}）"}, "ar": {"dofirst": "افعل أولًا:", "lower_t": "احتمال تعرّض للرصاص أقل", "lower_s": "ظهرت مخاطر أقل من هذه التسعة في إجاباتك. هذه أخبار جيدة، لكنها ليست ضمانًا: هذا الفحص لا يستطيع استبعاد رصاص لا تعرفه، ولا يوجد مستوى معروف آمن للرصاص في دم الطفل. واصل التنظيف الرطب وغسل اليدين، واسأل طبيبًا عن اختبار رصاص الدم متى قلقت، خاصة عند 12 و24 شهرًا.", "medium_t": "احتمال تعرّض للرصاص متوسط", "medium_s": "ظهرت عدة مصادر رصاص محتملة في إجاباتك. نفّذ الخطوات أدناه، بدءًا من اليوم، واسأل طبيب طفلك أو عيادته عن اختبار رصاص الدم — خاصة إذا كان طفلك بعمر 12 أو 24 شهرًا. هذه النتيجة ليست تشخيصًا؛ اختبار الدم وحده يمكن أن يُظهر مستوى رصاص دم الطفل.", "higher_t": "احتمال تعرّض للرصاص أعلى", "higher_s": "ظهرت مصادر رصاص محتملة كثيرة في إجاباتك. ابدأ الخطوات أدناه اليوم، واسأل طبيب طفلك أو عيادته بسرعة عن اختبار رصاص الدم. هذه النتيجة ليست تشخيصًا ولا تعني أن طفلك قد تضرر؛ اختبار الدم وحده يمكن أن يُظهر مستوى رصاص دمه، وأي علاج قرار الطبيب.", "answered": " أجبت بنعم عن {yes} ولا أعرف عن {unknown} من {total} أسئلة{left}.", "left": " ({n} دون إجابة بعد)", "steps": "خطواتك الأولى", "saved_in": "حُفظ على هذا الجهاز. يتزامن تقدم فحصك مع حساب المتعلم؛ وتبقى إجاباتك على هذا الجهاز.", "saved_out": "حُفظ على هذا الجهاز فقط. أنشئ حساب متعلم مجانيًا وسجل الدخول إذا أردت أن يتزامن تقدم الفحص مع حسابك؛ وتبقى إجاباتك على هذا الجهاز في كل حال.", "restored": "هذه النتيجة المحفوظة على هذا الجهاز{date}. غيّر أي إجابة واضغط «اعرض نتيجتي» لتحديثها.", "restored_date": " في {date}"}, "ur": {"dofirst": "پہلے یہ کریں:", "lower_t": "سیسے سے واسطے کا امکان کم", "lower_s": "ان نو خطرات میں سے کم آپ کے جوابات میں آئے۔ یہ اچھی خبر ہے مگر ضمانت نہیں: یہ جانچ اس سیسے کو خارج نہیں کر سکتی جسے آپ نہیں جانتے، اور بچے کے خون میں سیسے کی کوئی معلوم محفوظ سطح نہیں۔ گیلا صاف کرنا اور ہاتھ دھونا جاری رکھیں، اور جب بھی فکر ہو ڈاکٹر سے خون میں سیسے کے ٹیسٹ کے بارے میں پوچھیں، خاص کر 12 اور 24 ماہ پر۔", "medium_t": "سیسے سے واسطے کا امکان درمیانہ", "medium_s": "آپ کے جوابات میں سیسے کے کئی ممکنہ ذرائع آئے۔ نیچے کے اقدامات کریں، آج سے شروع کر کے، اور بچے کے ڈاکٹر یا کلینک سے خون میں سیسے کے ٹیسٹ کے بارے میں پوچھیں — خاص کر اگر بچہ 12 یا 24 ماہ کا ہو۔ یہ نتیجہ تشخیص نہیں؛ صرف خون کا ٹیسٹ بچے کے خون میں سیسے کی سطح بتا سکتا ہے۔", "higher_t": "سیسے سے واسطے کا امکان زیادہ", "higher_s": "آپ کے جوابات میں سیسے کے بہت سے ممکنہ ذرائع آئے۔ نیچے کے اقدامات آج شروع کریں، اور بچے کے ڈاکٹر یا کلینک سے جلد خون میں سیسے کے ٹیسٹ کے بارے میں پوچھیں۔ یہ نتیجہ تشخیص نہیں اور اس کا مطلب نہیں بچے کو نقصان پہنچا؛ صرف خون کا ٹیسٹ اس کے خون میں سیسے کی سطح بتا سکتا ہے، اور کوئی علاج ڈاکٹر کا فیصلہ ہے۔", "answered": " آپ نے {total} سوالات میں سے {yes} کا ہاں اور {unknown} کا نہیں معلوم جواب دیا{left}۔", "left": " ({n} ابھی بے جواب)", "steps": "آپ کے پہلے اقدامات", "saved_in": "اس آلے پر محفوظ۔ آپ کی جانچ کی پیش رفت سیکھنے والے کے اکاؤنٹ سے ہم آہنگ ہوتی ہے؛ جوابات اس آلے پر رہتے ہیں۔", "saved_out": "صرف اس آلے پر محفوظ۔ اگر آپ چاہتے ہیں جانچ کی پیش رفت اکاؤنٹ سے ہم آہنگ ہو تو مفت سیکھنے والے کا اکاؤنٹ بنائیں اور سائن ان کریں؛ جوابات بہرحال اس آلے پر رہتے ہیں۔", "restored": "یہ اس آلے پر محفوظ نتیجہ ہے{date}۔ کوئی جواب بدلیں اور اپ ڈیٹ کے لیے ”میرا نتیجہ دیکھیں“ دبائیں۔", "restored_date": " {date} کو"}, "hi": {"dofirst": "पहले यह करें:", "lower_t": "सीसे के संपर्क की संभावना कम", "lower_s": "इन नौ जोखिमों में से कम आपके उत्तरों में आए। यह अच्छी खबर है पर गारंटी नहीं: यह जाँच उस सीसे को बाहर नहीं कर सकती जिसे आप नहीं जानते, और बच्चे के रक्त में सीसे का कोई ज्ञात सुरक्षित स्तर नहीं। गीली सफाई और हाथ धोना जारी रखें, और जब भी चिंता हो डॉक्टर से रक्त सीसा परीक्षण के बारे में पूछें, विशेषकर 12 व 24 महीने पर।", "medium_t": "सीसे के संपर्क की संभावना मध्यम", "medium_s": "आपके उत्तरों में सीसे के कई संभावित स्रोत आए। नीचे के कदम करें, आज से शुरू करके, और बच्चे के डॉक्टर या क्लिनिक से रक्त सीसा परीक्षण के बारे में पूछें — विशेषकर यदि बच्चा 12 या 24 महीने का हो। यह परिणाम निदान नहीं; केवल रक्त परीक्षण बच्चे के रक्त सीसा स्तर बता सकता है।", "higher_t": "सीसे के संपर्क की संभावना अधिक", "higher_s": "आपके उत्तरों में सीसे के बहुत संभावित स्रोत आए। नीचे के कदम आज शुरू करें, और बच्चे के डॉक्टर या क्लिनिक से शीघ्र रक्त सीसा परीक्षण के बारे में पूछें। यह परिणाम निदान नहीं और इसका अर्थ नहीं बच्चे को हानि हुई; केवल रक्त परीक्षण उसके रक्त सीसा स्तर बता सकता है, और कोई उपचार डॉक्टर का निर्णय है।", "answered": " आपने {total} प्रश्नों में से {yes} का हाँ और {unknown} का नहीं पता उत्तर दिया{left}।", "left": " ({n} अभी अनुत्तरित)", "steps": "आपके पहले कदम", "saved_in": "इस उपकरण पर सहेजा गया। आपकी जाँच प्रगति शिक्षार्थी खाते से सिंक होती है; उत्तर इस उपकरण पर रहते हैं।", "saved_out": "केवल इस उपकरण पर सहेजा गया। यदि आप चाहते हैं जाँच प्रगति खाते से सिंक हो तो मुफ़्त शिक्षार्थी खाता बनाएँ और साइन इन करें; उत्तर किसी भी हाल में इस उपकरण पर रहते हैं।", "restored": "यह इस उपकरण पर सहेजा परिणाम है{date}। कोई उत्तर बदलें और अद्यतन के लिए “मेरा परिणाम देखें” दबाएँ।", "restored_date": " {date} को"}, "bn": {"dofirst": "প্রথমে করুন:", "lower_t": "সীসার সংস্পর্শের সম্ভাবনা কম", "lower_s": "এই নয়টি ঝুঁকির কম আপনার উত্তরে এসেছে। এটি ভালো খবর, কিন্তু নিশ্চয়তা নয়: এই পরীক্ষা আপনার অজানা সীসাকে বাদ দিতে পারে না, এবং শিশুর রক্তে সীসার কোনো জানা নিরাপদ মাত্রা নেই। ভেজা পরিষ্কার ও হাত ধোয়া চালিয়ে যান, উদ্বেগ হলে ডাক্তারকে রক্তে সীসা পরীক্ষার কথা জিজ্ঞেস করুন, বিশেষ করে 12 ও 24 মাসে।", "medium_t": "সীসার সংস্পর্শের সম্ভাবনা মাঝারি", "medium_s": "আপনার উত্তরে সীসার কয়েকটি সম্ভাব্য উৎস এসেছে। নিচের পদক্ষেপগুলো করুন, আজ থেকে শুরু করে, এবং শিশুর ডাক্তার বা ক্লিনিককে রক্তে সীসা পরীক্ষার কথা জিজ্ঞেস করুন — বিশেষ করে শিশুর বয়স 12 বা 24 মাস হলে। এই ফলাফল রোগনির্ণয় নয়; শুধু রক্ত পরীক্ষাই শিশুর রক্তে সীসার মাত্রা বলতে পারে।", "higher_t": "সীসার সংস্পর্শের সম্ভাবনা বেশি", "higher_s": "আপনার উত্তরে সীসার অনেক সম্ভাব্য উৎস এসেছে। নিচের পদক্ষেপ আজ শুরু করুন, এবং শীঘ্র শিশুর ডাক্তার বা ক্লিনিককে রক্তে সীসা পরীক্ষার কথা জিজ্ঞেস করুন। এই ফলাফল রোগনির্ণয় নয় এবং এর মানে নয় শিশুর ক্ষতি হয়েছে; শুধু রক্ত পরীক্ষাই তার রক্তে সীসার মাত্রা বলতে পারে, এবং যেকোনো চিকিৎসা ডাক্তারের সিদ্ধান্ত।", "answered": " আপনি {total}টি প্রশ্নের মধ্যে {yes}টির হ্যাঁ ও {unknown}টির জানি না উত্তর দিয়েছেন{left}।", "left": " ({n}টি এখনো উত্তরহীন)", "steps": "আপনার প্রথম পদক্ষেপ", "saved_in": "এই ডিভাইসে সংরক্ষিত। আপনার পরীক্ষার অগ্রগতি শিক্ষার্থী অ্যাকাউন্টের সঙ্গে সিঙ্ক হয়; উত্তর এই ডিভাইসেই থাকে।", "saved_out": "শুধু এই ডিভাইসে সংরক্ষিত। পরীক্ষার অগ্রগতি অ্যাকাউন্টের সঙ্গে সিঙ্ক চাইলে বিনামূল্যের শিক্ষার্থী অ্যাকাউন্ট তৈরি করে সাইন ইন করুন; উত্তর যেকোনোভাবেই এই ডিভাইসে থাকে।", "restored": "এটি এই ডিভাইসে সংরক্ষিত ফলাফল{date}। যেকোনো উত্তর বদলে হালনাগাদের জন্য “আমার ফলাফল দেখুন” চাপুন।", "restored_date": " ({date})"}, "en": {"dofirst": "Do first:", "lower_t": "Lower chance of lead exposure", "lower_s": "Fewer of these nine risks showed up in your answers. That is good news, but it is not a guarantee: this check cannot rule out lead you do not know about, and there is no known safe level of lead in a child's blood. Keep up wet cleaning and hand washing, and ask a doctor about a blood lead test if you are ever worried, especially at 12 and 24 months.", "medium_t": "Medium chance of lead exposure", "medium_s": "Several possible lead sources showed up in your answers. Work through the steps below, starting today, and ask your child's doctor or clinic about a blood lead test — especially if your child is 12 or 24 months old. This result is not a diagnosis; only a blood test can show a child's blood lead level.", "higher_t": "Higher chance of lead exposure", "higher_s": "Many possible lead sources showed up in your answers. Start the steps below today, and ask your child's doctor or clinic promptly about a blood lead test. This result is not a diagnosis and it does not mean your child has been harmed; only a blood test can show a child's blood lead level, and any treatment is the doctor's decision.", "answered": " You answered yes to {yes} and don't know to {unknown} of {total} questions{left}.", "left": " ({n} not answered yet)", "steps": "Your first steps", "saved_in": "Saved on this device. Your check progress syncs with your learner account; your answers stay on this device.", "saved_out": "Saved on this device only. Create a free learner account and sign in if you want your check progress to sync with your account; your answers stay on this device either way.", "restored": "This is the result saved on this device{date}. Change any answer and press \"See my result\" to update it.", "restored_date": " on {date}"}};
  var T = I18N[(document.documentElement.lang || "en").slice(0, 2)] || I18N.en;
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (m, k) { return o[k]; }); }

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
    lower: { title: T.lower_t, summary: T.lower_s },
    medium: { title: T.medium_t, summary: T.medium_s },
    higher: { title: T.higher_t, summary: T.higher_s }
  };

  function render(ans, savedNote) {
    var s = score(ans);
    if (!s.answered) { resultBox.hidden = true; return; }
    var band = bandFor(s.total);
    bandEl.textContent = BAND_TEXT[band].title;
    summaryEl.textContent = BAND_TEXT[band].summary + fill(T.answered, {
      yes: s.yes, unknown: s.unknown, total: fields.length,
      left: s.answered < fields.length
        ? fill(T.left, { n: fields.length - s.answered }) : "" });
    stepsEl.innerHTML = "";
    var flagged = fields.filter(function (fs, i) {
      return ans[i] === "yes" || ans[i] === "unknown";
    });
    if (flagged.length) {
      var h = document.createElement("h3");
      h.textContent = T.steps;
      stepsEl.appendChild(h);
      var ul = document.createElement("ul");
      flagged.forEach(function (fs) {
        var action = fs.querySelector(".lfg-risk-action");
        if (!action) return;
        var li = document.createElement("li");
        li.textContent = action.textContent.replace(T.dofirst, "").replace(/^\s+/, "");
        ul.appendChild(li);
      });
      stepsEl.appendChild(ul);
    }
    savedEl.textContent = savedNote || (signedIn ? T.saved_in : T.saved_out);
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
    render(answers(), fill(T.restored, { date: prior.leadRiskCheck.date
      ? fill(T.restored_date, { date: prior.leadRiskCheck.date }) : "" }));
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
