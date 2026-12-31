/* academy-journey 17/12/2026, module check 31/12/2026 (v2 same day):
   one clear path Learn -> Practice -> Official -> Certificate. A
   module tick is no longer self-declared: ticking a lesson opens
   that module's end-of-module lesson check -- TWO questions from the
   lesson's own Self-check / Try-this material (a pool separate from
   the official examination bank), drawn and graded on the server
   (POST /api/account module_check_start/answer, answers never sent
   to the browser). Both answers must be correct, submitted together,
   to record the tick in the learner account; that server-verified
   progress is what opens the official examination.
   Stage flags (practice/official/portfolio) still sync as display
   state via progress_save, which ignores client-sent ticks. */
(function(){
"use strict";
var q=new URLSearchParams(location.search);
if(location.pathname.indexOf("/learn/exam/")>-1){
  var mode=q.get("mode");
  var btn=document.getElementById(mode==="official"?"lfg-start-official":"lfg-start-mock");
  if(mode&&btn){var sec=btn.closest("section,div")||btn;sec.style.outline="3px solid #b8860b";sec.style.borderRadius="12px";setTimeout(function(){btn.scrollIntoView({behavior:"smooth",block:"center"});btn.focus({preventScroll:true});},300);}
  return;
}
var box=document.querySelector(".lfg-journey");if(!box)return;
var lang=(document.documentElement.lang||"en").slice(0,2);
var prefix=lang==="en"?"":"/"+lang;
var STR={
en:{title:"Module check — answer both questions correctly to record this lesson as complete.",submit:"Check my answer",cancel:"Cancel",wrong:"Not correct. Re-read the lesson, then try a new question.",correct:"Correct — this lesson is recorded as complete in your account.",login:"Please sign in or register free first: the module check is recorded in your learner account.",loginLink:"Sign in / register",loading:"Loading the check question…",error:"Something went wrong. Please try again.",retry:"Try a new question",choose:"Please answer both questions first.",recorded:"Recorded complete (module check passed)",wait:"Please wait {s} seconds before the next question."},
vi:{title:"Kiểm tra cuối module — trả lời đúng cả hai câu hỏi để ghi nhận bài học này hoàn thành.",submit:"Kiểm tra đáp án",cancel:"Hủy",wrong:"Chưa đúng. Hãy đọc lại bài học rồi thử câu hỏi mới.",correct:"Đúng — bài học này đã được ghi nhận hoàn thành trong tài khoản của bạn.",login:"Hãy đăng nhập hoặc đăng ký miễn phí trước: kiểm tra module được ghi vào tài khoản học viên của bạn.",loginLink:"Đăng nhập / đăng ký",loading:"Đang tải câu hỏi kiểm tra…",error:"Có lỗi xảy ra. Vui lòng thử lại.",retry:"Thử câu hỏi mới",choose:"Hãy trả lời cả hai câu hỏi trước.",recorded:"Đã ghi nhận hoàn thành (đạt kiểm tra module)",wait:"Hãy chờ {s} giây trước câu hỏi tiếp theo."},
zh:{title:"模块检查——两题都答对即可将本课记录为完成。",submit:"检查我的答案",cancel:"取消",wrong:"不正确。请重读本课，然后尝试新题目。",correct:"正确——本课已记录在您的账户中为完成。",login:"请先登录或免费注册：模块检查会记录在您的学员账户中。",loginLink:"登录 / 注册",loading:"正在加载检查题…",error:"出现错误，请重试。",retry:"尝试新题目",choose:"请先选择一个答案。",recorded:"已记录完成（通过模块检查）",wait:"请等待 {s} 秒后再答下一题。"},
hi:{title:"मॉड्यूल जांच — इस पाठ को पूर्ण दर्ज करने के लिए दोनों प्रश्नों के सही उत्तर दें।",submit:"मेरा उत्तर जांचें",cancel:"रद्द करें",wrong:"सही नहीं है। पाठ फिर पढ़ें, फिर नया प्रश्न आज़माएं।",correct:"सही — यह पाठ आपके खाते में पूर्ण दर्ज हो गया है।",login:"पहले लॉग इन करें या मुफ़्त पंजीकरण करें: मॉड्यूल जांच आपके शिक्षार्थी खाते में दर्ज होती है।",loginLink:"लॉग इन / पंजीकरण",loading:"जांच प्रश्न लोड हो रहा है…",error:"कुछ गलत हो गया। फिर प्रयास करें।",retry:"नया प्रश्न आज़माएं",choose:"पहले एक उत्तर चुनें।",recorded:"पूर्ण दर्ज (मॉड्यूल जांच उत्तीर्ण)",wait:"अगले प्रश्न से पहले {s} सेकंड प्रतीक्षा करें।"},
es:{title:"Comprobación del módulo: responda correctamente a las dos preguntas para registrar esta lección como completada.",submit:"Comprobar mi respuesta",cancel:"Cancelar",wrong:"No es correcto. Vuelva a leer la lección y pruebe una pregunta nueva.",correct:"Correcto: esta lección queda registrada como completada en su cuenta.",login:"Inicie sesión o regístrese gratis primero: la comprobación del módulo se guarda en su cuenta de estudiante.",loginLink:"Iniciar sesión / registrarse",loading:"Cargando la pregunta de comprobación…",error:"Algo salió mal. Inténtelo de nuevo.",retry:"Probar una pregunta nueva",choose:"Elija primero una respuesta.",recorded:"Registrada como completada (comprobación superada)",wait:"Espere {s} segundos antes de la siguiente pregunta."},
fr:{title:"Contrôle du module — répondez correctement aux deux questions pour enregistrer cette leçon comme terminée.",submit:"Vérifier ma réponse",cancel:"Annuler",wrong:"Ce n'est pas correct. Relisez la leçon, puis essayez une nouvelle question.",correct:"Correct — cette leçon est enregistrée comme terminée dans votre compte.",login:"Connectez-vous ou inscrivez-vous gratuitement d'abord : le contrôle du module est enregistré dans votre compte apprenant.",loginLink:"Se connecter / s'inscrire",loading:"Chargement de la question de contrôle…",error:"Une erreur s'est produite. Veuillez réessayer.",retry:"Essayer une nouvelle question",choose:"Choisissez d'abord une réponse.",recorded:"Enregistrée comme terminée (contrôle réussi)",wait:"Attendez {s} secondes avant la question suivante."},
ar:{title:"فحص الوحدة — أجب عن السؤالين إجابة صحيحة لتسجيل هذا الدرس كمكتمل.",submit:"تحقق من إجابتي",cancel:"إلغاء",wrong:"غير صحيح. أعد قراءة الدرس ثم جرّب سؤالاً جديداً.",correct:"صحيح — سُجّل هذا الدرس كمكتمل في حسابك.",login:"سجّل الدخول أو أنشئ حساباً مجانياً أولاً: يُسجَّل فحص الوحدة في حساب المتعلم الخاص بك.",loginLink:"تسجيل الدخول / إنشاء حساب",loading:"جارٍ تحميل سؤال الفحص…",error:"حدث خطأ ما. حاول مرة أخرى.",retry:"جرّب سؤالاً جديداً",choose:"اختر إجابة أولاً.",recorded:"سُجّل كمكتمل (اجتاز فحص الوحدة)",wait:"انتظر {s} ثانية قبل السؤال التالي."},
bn:{title:"মডিউল যাচাই — এই পাঠ সম্পূর্ণ হিসেবে নথিভুক্ত করতে দুটি প্রশ্নেরই সঠিক উত্তর দিন।",submit:"আমার উত্তর যাচাই করুন",cancel:"বাতিল করুন",wrong:"সঠিক নয়। পাঠটি আবার পড়ে নতুন প্রশ্ন চেষ্টা করুন।",correct:"সঠিক — এই পাঠ আপনার অ্যাকাউন্টে সম্পূর্ণ হিসেবে নথিভুক্ত হয়েছে।",login:"আগে লগ ইন করুন বা বিনামূল্যে নিবন্ধন করুন: মডিউল যাচাই আপনার শিক্ষার্থী অ্যাকাউন্টে নথিভুক্ত হয়।",loginLink:"লগ ইন / নিবন্ধন",loading:"যাচাই প্রশ্ন লোড হচ্ছে…",error:"কিছু ভুল হয়েছে। আবার চেষ্টা করুন।",retry:"নতুন প্রশ্ন চেষ্টা করুন",choose:"আগে একটি উত্তর বেছে নিন।",recorded:"সম্পূর্ণ নথিভুক্ত (মডিউল যাচাই উত্তীর্ণ)",wait:"পরের প্রশ্নের আগে {s} সেকেন্ড অপেক্ষা করুন।"},
pt:{title:"Verificação do módulo — responda corretamente às duas perguntas para registar esta lição como concluída.",submit:"Verificar a minha resposta",cancel:"Cancelar",wrong:"Não está correto. Releia a lição e tente uma pergunta nova.",correct:"Correto — esta lição ficou registada como concluída na sua conta.",login:"Inicie sessão ou registe-se gratuitamente primeiro: a verificação do módulo é registada na sua conta de aluno.",loginLink:"Entrar / registar-se",loading:"A carregar a pergunta de verificação…",error:"Algo correu mal. Tente novamente.",retry:"Tentar uma pergunta nova",choose:"Escolha primeiro uma resposta.",recorded:"Registada como concluída (verificação aprovada)",wait:"Aguarde {s} segundos antes da pergunta seguinte."},
ru:{title:"Проверка модуля — ответьте правильно на оба вопроса, чтобы урок был отмечен завершённым.",submit:"Проверить мой ответ",cancel:"Отмена",wrong:"Неверно. Перечитайте урок и попробуйте новый вопрос.",correct:"Верно — урок отмечен завершённым в вашем аккаунте.",login:"Сначала войдите или зарегистрируйтесь бесплатно: проверка модуля записывается в ваш учебный аккаунт.",loginLink:"Войти / зарегистрироваться",loading:"Загрузка вопроса проверки…",error:"Что-то пошло не так. Попробуйте снова.",retry:"Попробовать новый вопрос",choose:"Сначала выберите ответ.",recorded:"Отмечено завершённым (проверка модуля сдана)",wait:"Подождите {s} секунд перед следующим вопросом."},
ur:{title:"ماڈیول جانچ — اس سبق کو مکمل درج کرنے کے لیے دونوں سوالوں کے درست جواب دیں۔",submit:"میرا جواب جانچیں",cancel:"منسوخ کریں",wrong:"درست نہیں۔ سبق دوبارہ پڑھیں، پھر نیا سوال آزمائیں۔",correct:"درست — یہ سبق آپ کے اکاؤنٹ میں مکمل درج ہو گیا ہے۔",login:"پہلے لاگ ان کریں یا مفت رجسٹر کریں: ماڈیول جانچ آپ کے طالب علم اکاؤنٹ میں درج ہوتی ہے۔",loginLink:"لاگ ان / رجسٹر",loading:"جانچ کا سوال لوڈ ہو رہا ہے…",error:"کچھ غلط ہو گیا۔ دوبارہ کوشش کریں۔",retry:"نیا سوال آزمائیں",choose:"پہلے ایک جواب منتخب کریں۔",recorded:"مکمل درج (ماڈیول جانچ کامیاب)",wait:"اگلے سوال سے پہلے {s} سیکنڈ انتظار کریں۔"},
id:{title:"Pemeriksaan modul — jawab kedua pertanyaan dengan benar untuk mencatat pelajaran ini sebagai selesai.",submit:"Periksa jawaban saya",cancel:"Batal",wrong:"Belum benar. Baca ulang pelajarannya, lalu coba pertanyaan baru.",correct:"Benar — pelajaran ini tercatat selesai di akun Anda.",login:"Masuk atau daftar gratis terlebih dahulu: pemeriksaan modul dicatat di akun pelajar Anda.",loginLink:"Masuk / daftar",loading:"Memuat pertanyaan pemeriksaan…",error:"Terjadi kesalahan. Silakan coba lagi.",retry:"Coba pertanyaan baru",choose:"Pilih jawaban terlebih dahulu.",recorded:"Tercatat selesai (pemeriksaan modul lulus)",wait:"Tunggu {s} detik sebelum pertanyaan berikutnya."}
};
var S=STR[lang]||STR.en;
var key="lfg-journey:"+location.pathname;
var state={done:[],practice:false,official:false,portfolio:false};
try{state=Object.assign(state,JSON.parse(localStorage.getItem(key)||"{}"));}catch(e){}
function canon(p){return p.replace(/^\/(vi|es|pt|fr|id|ar|ur|hi|bn|ru|zh)(?=\/)/,"");}
function persist(){try{localStorage.setItem(key,JSON.stringify(state));}catch(e){}}
function save(){persist();syncSoon();}
var syncTimer=null;
function syncSoon(){clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,800);}
function api(body){
  return fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json","X-LFG-Account":"1"},
    body:JSON.stringify(body)}).then(function(r){
      return r.json().catch(function(){return{};}).then(function(j){j._status=r.status;return j;});
    });
}
function adoptProgress(progress){
  if(!progress)return;
  var done=[];
  Object.keys(progress).forEach(function(k){
    if(canon(k)!==canon(location.pathname))return;
    var e=progress[k]||{};
    (e.verified||[]).forEach(function(i){if(done.indexOf(i)<0)done.push(i);});
    if(e.practice)state.practice=true;
    if(e.official)state.official=true;
    if(e.portfolio)state.portfolio=true;
  });
  state.done=done.sort(function(a,b){return a-b;});
  persist();applyDone();render();
}
function syncNow(){
  var prog={};prog[location.pathname]={done:state.done,practice:state.practice,
    official:state.official,portfolio:state.portfolio};
  api({action:"progress_save",progress:prog}).then(function(j){
    if(j&&j.ok)adoptProgress(j.progress);
  }).catch(function(){});
}
var main=document.getElementById("main")||document.body;
/* academy-mobile-group-b-2026-12-31: progress showed 0/4 on CHD
   (6 modules). Cause: the old scan took the first <ol> for which
   compareDocumentPosition(box) had the PRECEDING bit -- but an
   ancestor also sets PRECEDING, so the journey box's own 4-step
   <ol class="lfg-journey-steps"> matched first and became the
   "lessons" list (checkboxes landed on the steps). The real
   source is <ol id="lfg-lessons"> (6 <li> on CHD and every other
   faculty/programme fragment); fall back only to an <ol> that is
   outside the journey box and after it. Home/catalog/pathway
   pages have no lessons list: n=0, no progress, no checkboxes. */
var lessons=document.getElementById("lfg-lessons");
if(lessons&&lessons.tagName!=="OL")lessons=null;
if(!lessons){
  var lists=main.querySelectorAll("ol");
  for(var i=0;i<lists.length;i++){
    if(box.contains(lists[i]))continue;
    if(lists[i].compareDocumentPosition(box)&Node.DOCUMENT_POSITION_PRECEDING){lessons=lists[i];break;}
  }
}
var items=lessons?lessons.querySelectorAll(":scope > li"):[];
if(lessons&&!lessons.id)lessons.id="lfg-lessons";
var cta=box.querySelector(".lfg-journey-cta");
var prog=box.querySelector(".lfg-journey-progress");
var steps=box.querySelectorAll(".lfg-journey-steps li");
var labels={start:cta.getAttribute("data-start"),cont:cta.getAttribute("data-continue"),
  practice:cta.getAttribute("data-practice"),official:cta.getAttribute("data-official"),
  cert:cta.getAttribute("data-cert"),done:prog.getAttribute("data-done"),
  portfolio:cta.getAttribute("data-portfolio"),
  portfolioStatus:cta.getAttribute("data-portfolio-status")};
function render(){
  var n=items.length,d=state.done.filter(function(x){return x<n;}).length;
  prog.textContent=n?(d+"/"+n+" "+labels.done):"";
  var stage=0,href="#lfg-lessons",text=labels.start;
  if(state.portfolio&&box.getAttribute("data-portfolio")){stage=4;href="#lfg-portfolio";text=labels.portfolioStatus;}
  else if(state.official&&box.getAttribute("data-portfolio")){stage=3;href=box.getAttribute("data-portfolio");text=labels.portfolio;}
  else if(state.official){stage=3;href=box.getAttribute("data-verify");text=labels.cert;}
  else if(state.practice){stage=2;href=box.getAttribute("data-official");text=labels.official;}
  else if(n&&d>=n){stage=1;href=box.getAttribute("data-practice");text=labels.practice;}
  else if(d>0){text=labels.cont;}
  cta.textContent=text;cta.setAttribute("href",href);
  steps.forEach(function(li,i){li.classList.toggle("is-current",i===stage);li.classList.toggle("is-done",i<stage);});
}
function applyDone(){
  items.forEach(function(li,i){
    var cb=li.querySelector(".lfg-lesson-check input");if(!cb)return;
    var done=state.done.indexOf(i)>-1;
    cb.checked=done;cb.disabled=done;
    li.classList.toggle("is-done",done);
    if(done)cb.setAttribute("title",S.recorded);else cb.removeAttribute("title");
  });
}
/* ---- end-of-module check panel ---- */
/* checker-mobile-M2-2026-12-31: anchoring the panel between the
   sticky header and the fixed bottom nav, and restoring focus to
   the lesson tick on close, used to live only in academy-forms.js
   (MutationObserver watchModuleCheck) -- but 21/52 lessons pages,
   all 11 faculties incl. CHD, never load forms.js, so there the
   panel title/question could park under the header and closing
   dropped focus to <body>. Journey loads on every lessons page,
   so the mechanism lives here now and forms.js is not needed.
   Double-anchor guard: on pages loading BOTH files, forms.js
   still observes the panel and would scrollIntoView it a second
   time (its observer fires as a microtask, after journey has
   already anchored synchronously in the same task). The panel's
   own scrollIntoView therefore swallows external calls within
   1.5s of a journey anchor; journey's own calls carry the
   __lfgSelfAnchor flag and always pass. Focus needs no guard:
   both files focus the same first control with preventScroll,
   and forms.js already skips its focus restore when focus is
   not on <body> -- journey restores synchronously on close, so
   the observer sees the lesson tick focused and stands down.
   The nav bars themselves are never hidden or moved. */
function navInsets(){
  var top=12,bottom=12;
  try{
    var vh=window.innerHeight||0;
    document.querySelectorAll("header.nav,.lfg-bottomnav")
    .forEach(function(bar){
      if(!bar.getBoundingClientRect)return;
      var r=bar.getBoundingClientRect();
      if(!r.height)return;
      if(r.top<=1&&r.bottom>top)top=r.bottom+8;
      if(vh&&r.bottom>=vh-1&&vh-r.top+8>bottom)bottom=vh-r.top+8;
    });
    if(vh){
      top=Math.min(top,Math.round(vh*0.4));
      bottom=Math.min(bottom,Math.round(vh*0.4));
    }
  }catch(e){/* defaults stand */}
  return{top:top,bottom:bottom};
}
function focusOnly(elm){
  if(!elm||typeof elm.focus!=="function")return;
  try{elm.focus({preventScroll:true});}
  catch(e){elm.focus();}
}
function guardAnchor(panel){
  if(typeof panel.scrollIntoView!=="function"||panel.__lfgAnchorGuarded)return;
  var native=panel.scrollIntoView;
  panel.__lfgAnchorGuarded=true;
  panel.__lfgLastAnchor=0;
  panel.scrollIntoView=function(opts){
    var now=Date.now();
    if(!panel.__lfgSelfAnchor&&now-panel.__lfgLastAnchor<1500)return;
    panel.__lfgLastAnchor=now;
    return native.call(panel,opts);
  };
}
function anchorPanel(panel,focusEl){
  try{
    var ins=navInsets();
    if(panel.style){
      panel.style.scrollMarginTop=ins.top+"px";
      panel.style.scrollMarginBottom=ins.bottom+"px";
    }
    if(typeof panel.scrollIntoView==="function"){
      var reduced=!!(window.matchMedia&&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      panel.__lfgSelfAnchor=true;
      try{
        panel.scrollIntoView({block:"start",
          behavior:reduced?"auto":"smooth"});
      }finally{panel.__lfgSelfAnchor=false;}
    }
  }catch(e){/* focus below still lands */}
  focusOnly(focusEl);
}
var openPanel=null,openOpener=null;
function closePanel(restore){
  var panel=openPanel,opener=openOpener;
  openPanel=null;openOpener=null;
  if(!panel)return;
  panel.remove();
  if(restore===false)return;
  /* Restore only when focus was lost with the panel (on <body>,
     or still pointing inside the removed panel); never steal it
     from somewhere the learner deliberately moved to. A passed
     lesson's tick is disabled, so fall back to the journey CTA. */
  var ae=document.activeElement;
  if(ae&&ae!==document.body&&ae!==panel&&
     !(panel.contains&&panel.contains(ae)))return;
  focusOnly(opener&&!opener.disabled?opener:cta);
}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;
  if(text!=null)e.textContent=text;return e;}
function openCheck(li,idx,opener){
  closePanel(false);
  var panel=el("div","lfg-modcheck");
  panel.setAttribute("role","group");
  panel.setAttribute("aria-label",S.title);
  var title=el("p","lfg-modcheck-title",S.title);
  var body=el("div","lfg-modcheck-body");
  var msg=el("p","lfg-modcheck-msg");
  msg.setAttribute("aria-live","polite");
  panel.appendChild(title);panel.appendChild(body);panel.appendChild(msg);
  guardAnchor(panel);
  li.appendChild(panel);openPanel=panel;
  openOpener=opener||li.querySelector(".lfg-lesson-check input");
  /* Loading state: anchor the panel title into the clear band,
     keep focus on the tick the learner just used. */
  anchorPanel(panel,null);
  startCheck(panel,body,msg,idx);
}
function markDone(idx){
  if(state.done.indexOf(idx)<0)state.done.push(idx);
  state.done.sort(function(x,y){return x-y;});
  persist();applyDone();render();syncNow();
}
function retryRow(panel,body,msg,idx){
  var retry=el("button","lfg-modcheck-submit",S.retry);
  retry.type="button";
  retry.addEventListener("click",function(){
    startCheck(panel,body,msg,idx);anchorPanel(panel,null);
  });
  var cancel=el("button","lfg-modcheck-cancel",S.cancel);
  cancel.type="button";
  cancel.addEventListener("click",function(){closePanel(true);});
  body.appendChild(retry);body.appendChild(cancel);
  anchorPanel(panel,retry);
}
function startCheck(panel,body,msg,idx){
  body.textContent="";msg.textContent=S.loading;
  api({action:"module_check_start",path:location.pathname,module:idx,lang:lang})
  .then(function(j){
    if(j&&j.ok&&j.already_recorded){
      body.textContent="";msg.textContent=S.correct;markDone(idx);
      var doneBtn0=el("button","lfg-modcheck-submit",S.cancel);
      doneBtn0.type="button";
      doneBtn0.addEventListener("click",function(){closePanel(true);});
      body.appendChild(doneBtn0);anchorPanel(panel,doneBtn0);
    }else if(j&&j.ok&&j.questions&&j.questions.length===2){
      msg.textContent="";
      var groups=[];
      j.questions.forEach(function(q,qi){
        var qEl=el("p","lfg-modcheck-q",(qi+1)+"/2 · "+q.question);
        body.appendChild(qEl);
        var name="lfg-modcheck-"+idx+"-"+qi+"-"+Date.now();
        var radios=[];
        (q.options||[]).forEach(function(opt,oi){
          var lab=el("label","lfg-modcheck-opt");
          var r=document.createElement("input");
          r.type="radio";r.name=name;r.value=String(oi);
          lab.appendChild(r);lab.appendChild(document.createTextNode(" "+opt));
          body.appendChild(lab);radios.push(r);
        });
        groups.push(radios);
      });
      var row=el("div","lfg-modcheck-row");
      var submit=el("button","lfg-modcheck-submit",S.submit);
      submit.type="button";
      var cancel=el("button","lfg-modcheck-cancel",S.cancel);
      cancel.type="button";
      cancel.addEventListener("click",function(){closePanel(true);});
      submit.addEventListener("click",function(){
        var choices=groups.map(function(radios){
          var chosen=null;
          radios.forEach(function(r){if(r.checked)chosen=parseInt(r.value,10);});
          return chosen;
        });
        if(choices.indexOf(null)>-1){msg.textContent=S.choose;return;}
        submit.disabled=true;msg.textContent=S.loading;
        api({action:"module_check_answer",token:j.token,choices:choices})
        .then(function(a){
          if(a&&a.ok&&a.correct){
            body.textContent="";msg.textContent=S.correct;markDone(idx);
            var doneBtn=el("button","lfg-modcheck-submit",S.cancel);
            doneBtn.type="button";
            doneBtn.addEventListener("click",function(){closePanel(true);});
            body.appendChild(doneBtn);anchorPanel(panel,doneBtn);
          }else if(a&&a.ok&&a.correct===false){
            body.textContent="";
            msg.textContent=S.wrong+(a.retry_after?" "+S.wait.replace("{s}",a.retry_after):"");
            retryRow(panel,body,msg,idx);
          }else if(a&&a.error==="module_check_cooldown"){
            body.textContent="";
            msg.textContent=S.wait.replace("{s}",a.retry_after||30);
            retryRow(panel,body,msg,idx);
          }else{
            /* Superseded/expired start: offer a fresh question. */
            body.textContent="";msg.textContent=S.error;
            retryRow(panel,body,msg,idx);
          }
        }).catch(function(){submit.disabled=false;msg.textContent=S.error;});
      });
      row.appendChild(submit);row.appendChild(cancel);
      body.appendChild(row);
      /* Anchor the panel (title + first question) into the clear
         band, not just the first radio under the sticky header. */
      anchorPanel(panel,groups[0]&&groups[0][0]);
    }else if(j&&(j._status===401||j.error==="not_logged_in")){
      body.textContent="";msg.textContent=S.login+" ";
      var a=el("a",null,S.loginLink);
      a.setAttribute("href",prefix+"/academy/dashboard/");
      msg.appendChild(a);
      var cancelLogin=el("button","lfg-modcheck-cancel",S.cancel);
      cancelLogin.type="button";
      cancelLogin.addEventListener("click",function(){closePanel(true);});
      body.appendChild(cancelLogin);anchorPanel(panel,cancelLogin);
    }else if(j&&j.error==="module_check_cooldown"){
      body.textContent="";
      msg.textContent=S.wait.replace("{s}",j.retry_after||30);
      retryRow(panel,body,msg,idx);
    }else{
      body.textContent="";msg.textContent=S.error;
      retryRow(panel,body,msg,idx);
    }
  }).catch(function(){
    body.textContent="";msg.textContent=S.error;
    retryRow(panel,body,msg,idx);
  });
}

items.forEach(function(li,i){
  var lab=document.createElement("label");lab.className="lfg-lesson-check";
  var cb=document.createElement("input");cb.type="checkbox";
  /* Name the lesson itself: "lessons finished 1" told a screen
     reader neither which lesson nor what ticking does. */
  var lessonTitle=(li.textContent||"").replace(/\s+/g," ").trim();
  cb.setAttribute("aria-label",
    (lessonTitle?lessonTitle+" — ":"")+(i+1)+"/"+items.length+" · "+labels.done);
  cb.addEventListener("change",function(){
    if(cb.checked){
      /* A tick is earned, not declared: revert and open the check. */
      cb.checked=false;
      openCheck(li,i,cb);
    }
  });
  lab.appendChild(cb);li.insertBefore(lab,li.firstChild);
});
applyDone();
api({action:"me"}).then(function(j){
  if(j&&j.logged_in){
    adoptProgress(j.progress||{});
    syncNow();
  }else if(j&&j.ok){
    /* Signed out: no server-verified ticks can exist for this
       browser session; clear any legacy self-declared local ticks. */
    state.done=[];persist();applyDone();render();
  }
}).catch(function(){});
cta.addEventListener("click",function(){
  var href=cta.getAttribute("href")||"";
  if(href.indexOf("mode=mock")>-1){state.practice=true;save();}
  if(href.indexOf("mode=official")>-1){state.official=true;save();}
});
var pform=document.querySelector('form[data-academy-form="portfolio"]');
if(pform){var pres=pform.querySelector('[data-form-result]');
  if(pres&&window.MutationObserver){new MutationObserver(function(){
    if(/APP-[A-Z2-9]{8}/.test(pres.textContent||'')){state.portfolio=true;save();render();}
  }).observe(pres,{childList:true,characterData:true,subtree:true});}}
render();
})();
