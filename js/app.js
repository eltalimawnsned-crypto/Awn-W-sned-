/* =========================================================
   منصة المحجة البيضاء — الموقع العام (للزوار والطلاب)
   لا يحتوي هذا الملف على أي واجهة أو عملية إدارية؛ لوحة الإدارة
   مستقلة في admin/ وتعمل بحسابات إدارية وصلاحيات منفصلة.
   ========================================================= */
(function () {
  "use strict";
  if (window.MH_FRAME_HOST) return; /* الحاسوب: المنصة تعمل داخل الإطار الأوسط */
  const {
    state, save, resetState, $, $$, esc, uid, today, fmtDate, arNum, paras, toast, EMBED_OK, confirmTap,
    ytId, videoBlock, course, teacher, seriesName, me, allStudents, progressOf, passed,
    seriesOf, catOf, topics, topicsAll, libCats, groupsOf, subsOf, subName, inSpace, fmtSize, downloadUrl, pad2, verseCount, versesWord, lessonName, NOTE_SECTIONS, hasNotes,
    nextStep, currentCourse, continueCard, playlistsOf, lessonsIn, program, programs, programsWithPlaylist, stageOf, stageKey, unitDone, canRetake,
    isEmail, phoneMail, realEmail, normPhone, isPhone, findStudent, contactOf, hashPassword, verifyPassword, currentStaff, ROLES,
    ic, CAT_ICON, catCover, seriesCover, courseCover, coverImg,
  } = MH;
  const catIc = (id) => ic(CAT_ICON[id] || "book");

  /* ---- تذكّر آخر طالب دخل من هذا الجهاز (لعودة أسهل بعد الخروج) ---- */
  const LAST_KEY = "mahajja-last-student";
  /* يُحفظ الاسم ووسيلة الدخول فقط (لا كلمة مرور)، فيعود الطالب بكلمة مروره */
  const getLast = () => { try { const o = JSON.parse(localStorage.getItem(LAST_KEY) || "null"); return o && o.id && o.contact ? o : null; } catch (e) { return null; } };
  const isLast = (u) => { const l = getLast(); return !!(l && u && l.id === u.id); };
  const setLast = (u) => { try { localStorage.setItem(LAST_KEY, JSON.stringify({ id: u.id, name: u.name, contact: u.phone || realEmail(u.email) || u.email })); } catch (e) { /* */ } };
  const forgetLast = () => { try { localStorage.removeItem(LAST_KEY); } catch (e) { /* */ } };
  /* حقل كلمة مرور مع زر إظهار/إخفاء */
  const pwInput = (name, auto, extra = "") => `<span class="pw-field"><input type="password" name="${name}" required autocomplete="${auto}" ${extra}><button type="button" class="pw-toggle" data-pw-toggle aria-label="إظهار كلمة المرور" title="إظهار كلمة المرور"></button></span>`;
  const forgotHelp = `
          <button type="button" class="link small forgot-link" data-forgot>نسيت كلمة المرور؟</button>
          <div class="note forgot-help" hidden>لحماية حسابك، تُستعاد كلمة المرور عن طريق <b>إدارة المعهد</b>: تواصل معها من رقمك المسجّل، فتعطيك كلمة مرور مؤقتة تدخل بها ثم تغيّرها من صفحة «حسابي».<span class="forgot-wa"></span></div>`;
  /* تحقق كلمة مرور الطالب (يدعم الحسابات القديمة المخزّنة نصًا ويرقّيها إلى بصمة) */
  const checkStudentPw = async (u, pw) => {
    if (u.pwd) return verifyPassword(pw, u.pwd);
    if (u.password !== undefined && u.password === pw) { u.pwd = await hashPassword(pw); delete u.password; return true; }
    return false;
  };
  const regOpen = () => !!(state.settings && state.settings.regOpen);
  /* صفحة الدخول نفسها (#/student دون حساب) تعرض النماذج مباشرة، فلا حاجة للنافذة */
  const onAuthPage = () => !me() && /^#\/student\/?$/.test(location.hash);

  /* ---------------- القوالب المشتركة ---------------- */
  /* زر «مشاركة» أعلى الصفحة (واتساب). share: عنوان الرسالة، أو [العنوان، الرابط المختصر #/…] */
  /* المشاركة عبر واتساب في «الإعدادات» فقط؛ رأس الصفحة يحمل زر المفضلة وحده */
  const headShare = (share, fav) => {
    const favHtml = fav ? favBtn(fav) : "";
    return favHtml ? `<div class="ph-share-row">${favHtml}</div>` : "";
  };
  const pageHead = (title, sub, crumbs = [], share, fav) => `
    <section class="page-head">
      <div class="wrap">
        ${crumbs.length ? `<nav class="crumbs"><button type="button" class="ph-back" data-back="${esc((crumbs.filter(([, h]) => h).pop() || [, "#/"])[1])}" aria-label="رجوع">→ رجوع</button>${crumbs.map(([t, h]) => (h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join("<i>‹</i>")}</nav>` : ""}
        <h1>${esc(title)}</h1>
        ${sub ? `<p>${esc(sub)}</p>` : ""}
        ${headShare(share, fav)}
      </div>
    </section>`;

  const typeLabel = { video: "مرئي", audio: "صوتي", text: "مقال", book: "كتاب", file: "ملف تعليمي" };
  const typeIcon = { video: "▶", audio: "♪", text: "☰", book: "📕", file: "📄" };
  /* رابط المادة: الكتب في المكتبة، وكل ما سواها (مرئي، صوتي، مقال، ملف تعليمي) في فضاء الطلاب */
  const itemHref = (it) => (it.type === "book" ? "#/library/item/" : "#/space/item/") + it.id;

  // صف مختصر للمادة: أيقونة النوع بدل صورة الغلاف المتكررة
  const libCard = (it) => `
    <a class="lib-row" href="${itemHref(it)}">
      <span class="lib-type ty-${it.type}" aria-hidden="true">${typeIcon[it.type]}</span>
      <span class="lib-info">
        <b>${esc(it.title)}</b>
        <small>${esc(it.author)}${it.type === "book" || it.type === "file" ? (it.size ? " · " + fmtSize(it.size) : "") : it.duration ? " · " + esc(it.duration) : ""}${it.sub && subName(it.cat, it.sub) ? " · " + esc(subName(it.cat, it.sub)) : ""}</small>
      </span>
      <span class="lib-tag">${typeLabel[it.type]}</span>
    </a>`;

  /* حالة الطالب مع الدورة: ملتحق، أو طلب قيد المراجعة، أو مرفوض، أو لا شيء */
  const joinState = (u, cid) => (u && u.enrolled[cid] ? "enrolled" : ((state.myRequests || {})[cid] || "none"));
  const JOIN_TAG = { pending: `<span class="reg-tag pending-tag">طلبك قيد المراجعة</span>`, rejected: `<span class="reg-tag rejected-tag">لم يُقبل الطلب</span>` };

  const courseCard = (c, u) => {
    const js = joinState(u, c.id);
    const p = js === "enrolled" ? progressOf(u, c) : 0;
    const t = teacher(c.teacher);
    return `
    <article class="card course-card">
      <a class="course-band" href="#/courses/${esc(c.id)}" style="--c:${esc(c.color || "#3B3668")}">
        ${coverImg(courseCover(c))}
        <small>${esc(catOf(c.topic).name)}</small>
        <h3>${esc(c.title)}</h3>
        ${JOIN_TAG[js] || ""}
      </a>
      <div class="card-body">
        <p>${esc(c.desc)}</p>
        <p class="muted meta-line"><span>${ic("user")}${esc(t ? t.name : "—")}</span><span>${ic("book")}${arNum(c.lessons.length)} دروس</span><span>${ic("quiz")}${c.quiz.length ? "اختبار وشهادة" : "دون اختبار"}</span></p>
        ${js === "enrolled" ? `<div class="bar"><span style="width:${p}%"></span></div><p class="muted small">أُنجز ${arNum(p)}٪</p>` : ""}
        <div class="actions">
          ${js === "enrolled"
            ? `<a class="btn" href="#/student/course/${esc(c.id)}">متابعة الدراسة</a>`
            : `<a class="btn ${js === "pending" ? "ghost" : ""}" href="#/courses/${esc(c.id)}">${js === "pending" ? "عرض الدورة" : "تفاصيل الدورة والالتحاق"}</a>`}
        </div>
      </div>
    </article>`;
  };

  /* ---------------- الصفحة الرئيسية ---------------- */
  /* المكتبة للكتب فقط، وكل ما سواها (مرئي، صوتي، مقال، ملف تعليمي) يُعرض في فضاء الطلاب ضمن قسمه */
  const isAV = inSpace;
  /* التاريخ الهجري (تقويم أم القرى)، مع تعديل بالأيام تضبطه الإدارة ليوافق رؤية الهلال محليًا */
  const hijriToday = () => {
    try {
      const off = Number(((state.settings || {}).home || {}).hijriOffset) || 0;
      return new Intl.DateTimeFormat("ar-u-ca-islamic-umalqura", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
        .format(new Date(Date.now() + off * 864e5));
    } catch (e) { return ""; }
  };
  const libDocs = () => state.library.filter((i) => i.type === "book");

  /* بطاقة موضوع في فضاء الطلاب: صورة واسعة + العنوان + زر الدخول */
  /* أيقونات مجموعات فضاء الطلاب */
  const GROUP_ICON = { "g-quran": "quran", "g-iman": "sparkles", "g-sunnah": "hadith", "g-fiqh": "scale" };
  /* المصحف الشريف: أول بطاقة داخل مجموعة «القرآن الكريم» */
  const mushafCard = () => `
    <a class="topic-card mushaf-tc" href="#/mushaf">
      <span class="topic-body">
        <span class="topic-ic" aria-hidden="true">${ic("book")}</span>
        <b>المصحف الشريف</b>
        <small>ورش · قالون · حفص</small>
      </span>
    </a>`;
  const topicCount = (id) => state.series.filter((s) => s.cat === id).length + state.library.filter((i) => isAV(i) && i.cat === id).length;
  const topicCard = (t) => {
    const n = topicCount(t.id);
    /* «الأدعية والأذكار» بلا محتوى: تفتح الأذكار (حصن المسلم) مباشرة بدل قسم فارغ مكرر */
    if (t.id === "adhkar" && !n) return `
    <a class="topic-card" href="#/adhkar">
      ${coverImg(catCover(t.id))}
      <span class="topic-body">
        <span class="topic-ic" aria-hidden="true">${catIc(t.id)}</span>
        <b>${esc(t.name)}</b>
        <small>من كتاب حصن المسلم · مع عدّاد لكل ذكر</small>
        <span class="topic-go">تصفّح ←</span>
      </span>
    </a>`;
    return `
    <a class="topic-card" href="#/space/${esc(t.id)}">
      ${coverImg(catCover(t.id))}
      <span class="topic-body">
        <span class="topic-ic" aria-hidden="true">${catIc(t.id)}</span>
        <b>${esc(t.name)}</b>
        <small>${n ? arNum(n) + " سلاسل ومواد" : (t.subs || []).length ? arNum(t.subs.length) + " أبواب · يُضاف محتواها قريبًا" : "يُضاف محتواه قريبًا"}</small>
        <span class="topic-go">تصفّح ←</span>
      </span>
    </a>`;
  };

  function viewHome() {
    const docs = libDocs();
    const h = (state.settings && state.settings.home) || {};
    return `
    ${me() && currentCourse(me()) ? `<section class="wrap continue-top">${continueCard(me())}</section>` : lastSeenCard()}
    <div class="home-orn" aria-hidden="true"></div>
    <section class="hero hero-slim">
      <div class="wrap hero-inner">
        <div class="hero-text">
          <img class="hero-logo" src="assets/logo-splash.png" alt="شعار معهد المحجة البيضاء" width="104" height="104">
          <h1>${esc(SITE.name)}</h1>
          <p class="slogan">«${esc(SITE.slogan)}»</p>
        </div>
        <div class="hero-art" aria-hidden="true">
          <svg viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="var(--sand)"/><stop offset="1" stop-color="var(--rose)"/></linearGradient></defs>
            <g fill="none" stroke="url(#g)" stroke-width="1.6">
              <circle cx="100" cy="100" r="58"/><circle cx="100" cy="100" r="34"/>
            </g>
            <clipPath id="heroLogo"><circle cx="100" cy="100" r="33"/></clipPath>
            <image href="assets/logo-mahajja.png" x="56" y="56" width="88" height="88" clip-path="url(#heroLogo)"/>
          </svg>
        </div>
      </div>
      <div class="wrap"><blockquote class="hadith">${esc(SITE.hadith)} <cite>— حديث شريف</cite></blockquote></div>
    </section>

    <section class="wrap home-search">
      <form class="search" data-form="globalSearch" role="search">
        <span class="hs-field"><svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input type="search" name="q" placeholder="ابحث عن درس، متن، كتاب، دورة…" aria-label="البحث في المنصة"></span>
        <button class="btn">بحث</button>
      </form>
    </section>
    <section class="wrap" id="installSlot"></section>
    ${fawaidCard()}

    <div class="home-grid">
    <section class="wrap section home-rows-first" id="home-library">
      <div class="lib-feature">
        ${coverImg(MH.fromRoot(h.libCover || "assets/illus/library.png"))}
        <div class="lib-feature-body">
          <span class="topic-ic" aria-hidden="true">${ic("library")}</span>
          <h2>${esc(h.libTitle || "المكتبة العلمية المفتوحة")}</h2>
          <p class="lib-slogan">«${esc(h.libSlogan || "ادخل واحصل على كتابك")}»</p>
          <a class="btn sm lib-go" href="#/library">استكشف المكتبة ←</a>
        </div>
      </div>
    </section>

    <section class="wrap section" id="home-space">
      <div class="lib-feature space-feature">
        ${coverImg(MH.fromRoot(h.spaceCover || "assets/illus/space.png"))}
        <div class="lib-feature-body">
          <span class="topic-ic" aria-hidden="true">${ic("cap")}</span>
          <h2>${esc(h.spaceTitle || "فضاء الطلاب")}</h2>
          <p class="lib-slogan">«${esc(h.spaceSlogan || "دروس وسلاسل علمية مفتوحة للجميع")}»</p>
          <a class="btn sm lib-go" href="#/space">تصفّح فضاء الطلاب ←</a>
        </div>
      </div>
    </section>

    <section class="wrap section" id="home-noor">
      <div class="lib-feature noor-feature">
        ${coverImg(MH.fromRoot(h.noorCover || "assets/illus/noor.png"))}
        <div class="lib-feature-body">
          <span class="topic-ic" aria-hidden="true">${ic("home")}</span>
          <h2>${esc(noor().title)}</h2>
          <p class="lib-slogan">«${esc(noor().slogan)}»</p>
          <a class="btn sm lib-go" href="#/noor">تصفّح المشروع ←</a>
        </div>
      </div>
    </section>

    <section class="wrap section" id="home-support">
      <div class="lib-feature">
        ${coverImg(MH.fromRoot(h.supportCover || "assets/illus/support.png"))}
        <div class="lib-feature-body">
          <span class="topic-ic" aria-hidden="true">${ic("heart")}</span>
          <h2>ادعم المعهد</h2>
          <p class="lib-slogan">«معًا نبني.. وبعطائكم نستمر»</p>
          <a class="btn sm lib-go" href="#/support">ساهم الآن ←</a>
        </div>
      </div>
    </section>
    </div>`;
  }

  /* ---------------- ادعم المعهد ----------------
     أبواب المساهمة ورقم التبرع تُدار من لوحة الإدارة (الصفحة الرئيسية ← ادعم المعهد) */
  const SUPPORT_DEFAULT = [
    { t: "كفالة التلميذ", a: "3 000", n: "أوقية قديمة شهريًا" },
    { t: "كفالة القسم الأول", a: "60 000", n: "أوقية قديمة شهريًا" },
    { t: "كفالة القسم الثاني", a: "60 000", n: "أوقية قديمة شهريًا" },
    { t: "كفالة تسيير المعهد", a: "140 000", n: "أوقية قديمة" },
  ];
  /* روابط التطبيقات البنكية في متجر آبل (صفحة التطبيق فيها زر «فتح» إن كان مثبّتًا) */
  const APP_LINKS = {
    "بنكيلي": { ios: "https://apps.apple.com/app/id1460115201", q: "Bankily", img: "bankily" },
    "مصرفي": { ios: "https://apps.apple.com/app/id1540766096", q: "Masrvi", img: "masrvi" },
    "سداد": { ios: "https://apps.apple.com/app/id1613951511", q: "Sedad BMI", img: "sedad" },
    "بيم بنك": { ios: "https://apps.apple.com/app/id6443923860", q: "bimbank Mobile", img: "bimbank" },
    "كليك": { ios: "https://apps.apple.com/app/id1673800108", q: "Click By BNM", img: "click" },
    "غزة باي": { ios: "https://apps.apple.com/app/id6737061636", q: "GazaPay", img: "gazapay" },
  };
  function openPayApp(btn) {
    const name = btn.dataset.payApp, num = btn.dataset.num;
    const k = APP_LINKS[name] || {};
    const done = () => toast(`تم نسخ الرقم ${num} — الصقه في خانة التحويل في تطبيق ${name}`);
    (navigator.clipboard ? navigator.clipboard.writeText(num) : Promise.reject()).then(done, () => toast(`رقم التبرع: ${num} — افتح تطبيق ${name}`));
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    const android = /android/i.test(navigator.userAgent);
    let url = "";
    if (ios && k.ios) url = k.ios;
    else if (android && k.q) url = "https://play.google.com/store/search?q=" + encodeURIComponent(k.q) + "&c=apps";
    if (url) setTimeout(() => { location.href = url; }, 900);
  }
  function viewSupport() {
    const h = (state.settings && state.settings.home) || {};
    const phone = String(h.supportPhone || "32203250").replace(/\D/g, "");
    const opts = Array.isArray(h.supportOpts) && h.supportOpts.length ? h.supportOpts : SUPPORT_DEFAULT;
    const apps = Array.isArray(h.supportApps) && h.supportApps.length ? h.supportApps : ["بنكيلي", "مصرفي", "سداد", "بيم بنك", "كليك", "غزة باي"];
    const pretty = phone.replace(/(\d{2})(?=\d)/g, "$1 ");
    const waNum = String(h.supportWa || "49434669").replace(/\D/g, "");
    const wa = (msg) => `https://wa.me/222${waNum}?text=${encodeURIComponent(msg)}`;
    return `
    ${pageHead("ادعم المعهد", "معًا نبني.. وبعطائكم نستمر", [["الرئيسية", "#/"], ["ادعم المعهد"]])}
    <section class="wrap section narrow support">
      <p class="sup-lead">كل مساهمة، مهما كانت، تصنع فرقًا في استمرار رسالة المعهد التعليمية.</p>
      <div class="sup-num">
        <small>للتبرع بأي مبلغ عبر جميع التطبيقات البنكية</small>
        <b dir="ltr">${esc(pretty)}</b>
        <div class="sup-acts">
          <button type="button" class="btn" data-copy-text="${esc(phone)}">نسخ الرقم</button>
          <a class="btn ghost" href="${esc(wa("السلام عليكم، أرغب في دعم معهد المحجة البيضاء."))}" target="_blank" rel="noopener">${WA_IC} تواصل عبر واتساب</a>
        </div>
      </div>
      <h2 class="sub-title mt">طريقة التبرع</h2>
      <p class="muted small">اختر تطبيقك: يُنسخ رقم التبرع تلقائيًا، ثم يُفتح التطبيق لتلصقه في خانة التحويل.</p>
      <div class="sup-apps">${apps.map((a) => { const k = APP_LINKS[a] || {}; return `<button type="button" class="sup-app" data-pay-app="${esc(a)}" data-ios="${esc(k.ios || "")}" data-num="${esc(phone)}">${k.img ? `<img class="sup-app-img" src="${MH.fromRoot("assets/pay/" + k.img + ".png")}" alt="" width="52" height="52" loading="lazy">` : `<span class="sup-app-ic">${esc(a.trim().charAt(0))}</span>`}<b>${esc(a)}</b></button>`; }).join("")}</div>
      <a class="btn block wa-share mt" href="${esc(wa("السلام عليكم، هذا إيصال تبرعي لمعهد المحجة البيضاء."))}" target="_blank" rel="noopener">${WA_IC} بعد التحويل: أرسل الإيصال عبر واتساب</a>
      <h2 class="sub-title mt">أو اكفل بابًا من أبواب المعهد</h2>
      <div class="sup-grid">${opts.map((o) => `
        <a class="sup-opt" href="${esc(wa(`السلام عليكم، أرغب في المساهمة في «${o.t}» (${o.a} ${o.n || ""}) لمعهد المحجة البيضاء.`))}" target="_blank" rel="noopener">
          <span>${esc(o.t)}</span><b dir="ltr">${esc(o.a)}</b><small>${esc(o.n || "")}</small><i>اكفل عبر واتساب</i>
        </a>`).join("")}</div>
      ${h.reportImg ? `<h2 class="sub-title mt">آخر تقرير مالي</h2>
        <figure class="box sup-report"><button type="button" class="fig-btn" data-zoom aria-label="تكبير التقرير"><img src="${esc(MH.fromRoot(h.reportImg))}" alt="التقرير المالي"></button><figcaption>اضغط للتكبير</figcaption></figure>` : ""}
      <p class="note mt">ⓘ تُسجَّل كل التبرعات وتصدر بها تقارير مالية شهرية. المعهد تابع لجمعية عون وسند الخيرية – موريتانيا.</p>
    </section>`;
  }

  /* ---------------- مشروع «نور بيت المسلم» ---------------- */
  const noor = () => state.noor || DEFAULT_NOOR;
  function viewNoor() {
    const n = noor();
    const axes = n.axes.filter((a) => !a.hidden);
    return `
    ${pageHead(n.title, "«" + n.slogan + "»", [["الرئيسية", "#/"], [n.title]], n.title + " — «" + n.slogan + "»")}
    <section class="wrap section narrow">
      <p class="noor-msg">${esc(n.mission)}</p>
      <div class="mx-entry two">
        <a class="mx-card" href="#/adhkar"><span class="mx-card-ic">${ic("hadith")}</span><span><b>الأذكار</b><small>من كتاب حصن المسلم</small></span></a>
        <a class="mx-card rose" href="#/tasbih"><span class="mx-card-ic">${ic("sparkles")}</span><span><b>المسبحة</b><small>عدّاد حرّ بلا ذكر محدد</small></span></a>
        <a class="mx-card qz-card" href="#/quiz"><span class="mx-card-ic">${ic("quiz")}</span><span><b>الأسئلة الدينية والتوعوية</b><small>القرآن · العلوم الشرعية · السيرة · الأخلاق · مكة والمدينة</small></span></a>
      </div>
      <h2 class="sec-title mt">محاور المشروع</h2>
      <div class="noor-rows">${axes.map((a, i) => `
        <details class="noor-row">
          <summary><span class="noor-ic" aria-hidden="true">${ic(a.icon || "book")}</span>
            <span class="noor-t"><b>${esc(a.name)}</b><small>${arNum((a.topics || []).length)} موضوعات · تُضاف دروسها قريبًا</small></span>
            <i class="noor-chev" aria-hidden="true"></i></summary>
          <ul>${(a.topics || []).map((t) => `<li>${esc(typeof t === "string" ? t : t.name)}</li>`).join("")}</ul>
        </details>`).join("")}</div>
    </section>`;
  }


  const annItem = (a) => `
    <article class="ann ${a.pinned ? "pinned" : ""}">
      <time>${fmtDate(a.date)}</time>
      <div><h3>${a.pinned ? "📌 " : ""}${esc(a.title)}</h3><p>${esc(a.body)}</p></div>
    </article>`;

  /* ---------------- المكتبة ---------------- */
  function viewLibrary(params) {
    const cat = params.get("cat") || "all";
    const q = (params.get("q") || "").trim();
    const docs = libDocs();
    let items = docs.filter((i) => cat === "all" || i.cat === cat).sort((a, b) => (b.type === "book") - (a.type === "book"));
    if (q) items = items.filter((i) => [i.title, i.author, i.desc].join(" ").includes(q));
    const cats = libCats().filter((t) => docs.some((i) => i.cat === t.id));
    const link = (k, v) => {
      const p = new URLSearchParams(params);
      v === "all" ? p.delete(k) : p.set(k, v);
      const qs = p.toString();
      return "#/library" + (qs ? "?" + qs : "");
    };
    const catObj = cat !== "all" ? catOf(cat) : null;
    return `
    ${pageHead("المكتبة العلمية المفتوحة", "«ادخل واحصل على كتابك» — كتب علمية مجانية تفتحها وتنزّلها دون تسجيل.", [["الرئيسية", "#/"], ["المكتبة العلمية", catObj || q ? "#/library" : null], ...(catObj ? [[catObj.name]] : q ? [["نتائج البحث"]] : [])], "المكتبة العلمية — منصة المحجة البيضاء")}
    <section class="wrap section">
      <form class="search" id="libSearch" role="search">
        <input type="search" name="q" placeholder="ابحث عن كتاب أو مؤلف…" value="${esc(q)}" aria-label="بحث في المكتبة">
        <button class="btn">بحث</button>
      </form>
      <div class="chips">
        <a class="chip ${cat === "all" ? "on" : ""}" href="${link("cat", "all")}">الكل</a>
        ${cats.map((t) => `<a class="chip ${cat === t.id ? "on" : ""}" href="${link("cat", t.id)}">${catIc(t.id)}${esc(t.name)}</a>`).join("")}
      </div>
      <h2 class="sec-title">${q ? "نتائج البحث" : catObj ? esc(catObj.name) : "الكتب"} <small class="muted">(${arNum(items.length)})</small></h2>
      <div class="row-list">${items.map(libCard).join("") || `<div class="empty">${q || catObj ? "لا توجد كتب مطابقة." : "تُضاف الكتب إلى المكتبة قريبًا بإذن الله."}</div>`}</div>
    </section>`;
  }

  function viewLibraryItem(id) {
    const it = state.library.find((i) => i.id === id);
    if (!it) return viewNotFound();
    const cat = catOf(it.cat);
    const av = isAV(it);
    const related = state.library.filter((i) => i.cat === it.cat && i.id !== it.id && isAV(i) === av).slice(0, 4);
    if (av) rememberLast({ href: "#/space/item/" + it.id, title: it.title, sub: cat.name, audio: it.type === "audio" });
    let media = "";
    if (it.type === "video") media = videoBlock(it.video, it.title);
    if (it.type === "audio")
      media = `<div class="audio-box"><div class="disc">📖</div><div><strong>${esc(it.title)}</strong><small>بصوت القارئ ${esc(it.author)}</small>${EMBED_OK ? `<audio controls preload="none" src="${esc(it.src)}"></audio>` : `<a class="btn sm" href="${esc(it.src)}" target="_blank" rel="noopener">▶ استماع للتلاوة</a>`}</div></div>`;
    return `
    ${pageHead(it.title, it.desc, av
      ? [["الرئيسية", "#/"], ["فضاء الطلاب", "#/space"], [cat.name, "#/space/" + cat.id], [it.title]]
      : [["الرئيسية", "#/"], ["المكتبة العلمية", "#/library"], [cat.name, "#/library?cat=" + cat.id], [it.title]], it.title,
      { k: "item:" + it.id, href: (av ? "#/space/item/" : "#/library/item/") + it.id, title: it.title, sub: it.author || cat.name, kind: it.type })}
    <section class="wrap section detail">
      <div class="detail-main">
        ${media}
        ${it.content ? `<article class="prose">${paras(it.content)}</article>` : ""}
        ${it.type === "book" ? `<div class="book-box">
          <span class="book-ic" aria-hidden="true">${ic("book")}</span>
          <div class="book-info"><b>${esc(it.title)}</b><small>${esc(it.author)}${it.size ? " · PDF " + fmtSize(it.size) : ""}${it.pages ? " · " + arNum(it.pages) + " صفحة" : ""}</small></div>
          ${it.file ? `<div class="actions">
            <a class="btn" href="${esc(it.file)}" target="_blank" rel="noopener">${ic("book")} فتح الكتاب</a>
            <a class="btn ghost" href="${esc(downloadUrl(it.file, it.title))}" download>${ic("download")} تنزيل مجانًا</a>
          </div>` : `<p class="muted">لم يُرفع ملف الكتاب بعد.</p>`}
        </div>` : it.file ? `<div class="actions"><a class="btn" href="${esc(it.file)}" target="_blank" rel="noopener">${ic("file")} فتح الملف</a>${it.type === "file" ? `<a class="btn ghost" href="${esc(downloadUrl(it.file, it.title))}" download>${ic("download")} تنزيل</a>` : ""}</div>` : ""}
        ${it.points ? `<div class="box"><h3>محاور الدرس</h3><ol class="points">${it.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ol></div>` : ""}
      </div>
      <aside class="detail-side">
        <div class="box">
          <dl class="meta">
            <dt>القسم</dt><dd>${catIc(cat.id)} ${esc(cat.name)}</dd>
            ${it.sub && subName(it.cat, it.sub) ? `<dt>الباب</dt><dd><a href="#/space/${esc(cat.id)}?sub=${esc(it.sub)}">${esc(subName(it.cat, it.sub))}</a></dd>` : ""}
            <dt>${it.type === "audio" ? "القارئ" : it.type === "video" ? "المُلقي" : "المؤلف"}</dt><dd>${esc(it.author)}</dd>
            <dt>النوع</dt><dd>${typeLabel[it.type]}</dd>
            ${it.duration ? `<dt>المدة</dt><dd>${esc(it.duration)}</dd>` : ""}
            ${it.level ? `<dt>المستوى</dt><dd>${esc(it.level)}</dd>` : ""}
          </dl>
          ${shareButtons(it.title)}
        </div>
        ${related.length ? `<div class="box"><h3>مواد ذات صلة</h3><ul class="rel">${related.map((r) => `<li><a href="${itemHref(r)}"><span>${typeIcon[r.type]}</span>${esc(r.title)}</a></li>`).join("")}</ul></div>` : ""}
      </aside>
    </section>`;
  }


  /* زر واتساب للتواصل مع الإدارة (يظهر إذا حدّدت الإدارة رقمها) */
  const waNumber = () => String(((state.settings || {}).home || {}).whatsapp || "").replace(/\D/g, "");
  const waBtn = (text, label = "تواصل مع الإدارة عبر واتساب") => waNumber()
    ? `<a class="btn block wa-btn" href="https://wa.me/${waNumber()}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener"><span aria-hidden="true">💬</span> ${esc(label)}</a>` : "";

  /* البحث في فضاء الطلاب: السلاسل والمتون، وقوائم التشغيل، والحلقات، والدروس المفردة */
  const norm = (t) => String(t || "").replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
  function spaceResults(q) {
    const k = norm(q).trim();
    if (!k) return "";
    const hit = (...xs) => xs.some((x) => norm(x).includes(k));
    const vis = (cat) => topics().some((t) => t.id === cat);
    const ser = state.series.filter((s) => vis(s.cat) && hit(s.name, s.matn, s.author, s.desc));
    const pls = state.courses.filter((c) => { const s = seriesOf(c.series); return s && vis(s.cat) && hit(c.title, c.desc); });
    const eps = [];
    state.courses.forEach((c) => { const s = seriesOf(c.series); if (!s || !vis(s.cat)) return; c.lessons.forEach((l) => { if (hit(l.topic, l.title, l.summary)) eps.push({ c, l, s }); }); });
    const singles = state.library.filter((i) => isAV(i) && vis(i.cat) && hit(i.title, i.author, i.desc));
    const n = ser.length + pls.length + eps.length + singles.length;
    return `
      <h2 class="sec-title">نتائج البحث عن «${esc(q)}» <small class="muted">(${arNum(n)})</small></h2>
      ${ser.length ? `<h3 class="sub-title">المتون والسلاسل</h3><div class="topic-grid mb">${ser.map(seriesCard).join("")}</div>` : ""}
      ${pls.length ? `<h3 class="sub-title">قوائم التشغيل</h3><ul class="found mb">${pls.map((c) => `<li><a href="#/playlist/${c.id}"><span class="num-pill">${ic("play")}</span><span><b>${esc(c.title)}</b><small class="muted">${esc(seriesOf(c.series).name)} · ${arNum(c.lessons.length)} حلقات</small></span></a></li>`).join("")}</ul>` : ""}
      ${eps.length ? `<h3 class="sub-title">الحلقات</h3><ul class="found mb">${eps.slice(0, 30).map(({ c, l, s }) => `<li><a href="#/lesson/${c.id}/${l.id}"><span class="num-pill">${pad2(l.num)}</span><span><b>${esc(l.topic)}</b><small class="muted">${esc(s.name)} — ${esc(c.title)}</small></span></a></li>`).join("")}</ul>` : ""}
      ${singles.length ? `<h3 class="sub-title">دروس ومقالات وملفات</h3><div class="row-list mb">${singles.map(libCard).join("")}</div>` : ""}
      ${n ? "" : `<div class="empty">لا توجد نتائج مطابقة. جرّب كلمة أخرى، أو تصفّح الموضوعات أدناه.</div>`}
      <h2 class="sec-title mt">الموضوعات</h2>`;
  }

  /* ---------------- فضاء الطلاب: الموضوعات ---------------- */
  function viewSpace(params) {
    const q = ((params && params.get("q")) || "").trim();
    /* روابط المجموعات (من أسفل الموقع): الانتقال إلى المجموعة المطلوبة */
    const gid = params && params.get("g");
    if (gid) setTimeout(() => { const el = document.getElementById("grp-" + gid); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 80);
    return `
    ${pageHead("فضاء الطلاب", "دروس وسلاسل علمية مفتوحة للجميع، مرتبة حسب الأقسام.", [["الرئيسية", "#/"], ["فضاء الطلاب", q ? "#/space" : null], ...(q ? [["نتائج البحث"]] : [])], "فضاء الطلاب — منصة المحجة البيضاء")}
    <section class="wrap section">
      <form class="search" id="spaceSearch" role="search">
        <input type="search" name="q" value="${esc(q)}" placeholder="ابحث عن متن أو سلسلة أو حلقة أو مقال…" aria-label="بحث في فضاء الطلاب">
        <button class="btn">بحث</button>
      </form>
      ${spaceResults(q)}
      ${q ? "" : `<nav class="grp-nav" aria-label="أقسام فضاء الطلاب">${groupsOf(topics()).map(({ g }, i) => `
        <a href="#/space?g=${esc(g.id)}" class="grp-dot g${i % 4}"><span class="grp-ic">${ic(GROUP_ICON[g.id] || "book")}</span><b>${esc(g.name)}</b></a>`).join("")}</nav>`}
      ${groupsOf(topics()).map(({ g, items }, i) => `
        <div class="grp-head g${i % 4}" id="grp-${esc(g.id)}"><span class="grp-ic">${ic(GROUP_ICON[g.id] || "book")}</span><span><h2>${esc(g.name)}</h2><small>${arNum(items.length + (g.id === "g-quran" ? 1 : 0))} أقسام</small></span></div>
        <div class="topic-grid grp-grid g${i % 4} mb">${g.id === "g-quran" ? mushafCard() : ""}${items.map(topicCard).join("")}</div>`).join("")}
      <p class="note mt">ⓘ الاختبارات والامتحانات والشهادات في قسم <a href="#/courses">الدورات المتاحة</a>.</p>
    </section>`;
  }

  function viewTopic(id, params) {
    const t = topicsAll().find((x) => x.id === id);
    if (!t || t.hidden) return viewNotFound();
    const subs = subsOf(t.id);
    const sub = subs.some((x) => x.id === (params && params.get("sub"))) ? params.get("sub") : "";
    const inSub = (x) => !sub || x.sub === sub;
    const allSer = state.series.filter((s) => s.cat === t.id);
    const allSingles = state.library.filter((i) => isAV(i) && i.cat === t.id);
    const ser = allSer.filter(inSub);
    const singles = allSingles.filter(inSub);
    const count = (sid) => allSer.filter((x) => x.sub === sid).length + allSingles.filter((x) => x.sub === sid).length;
    const block = (title, list) => (list.length ? `<h2 class="sec-title">${title} <small class="muted">(${arNum(list.length)})</small></h2><div class="row-list mb">${list.map(libCard).join("")}</div>` : "");
    const subObj = subs.find((x) => x.id === sub);
    return `
    ${pageHead(subObj ? subObj.name : t.name, subObj ? t.name : t.desc, [["الرئيسية", "#/"], ["فضاء الطلاب", "#/space"], [t.name, sub ? "#/space/" + t.id : null], ...(subObj ? [[subObj.name]] : [])], (subObj ? subObj.name : t.name) + " — منصة المحجة البيضاء")}
    <section class="wrap section">
      ${subs.length ? `<nav class="chips sub-chips mb" aria-label="أبواب القسم">
        <a class="chip ${sub ? "" : "on"}" href="#/space/${esc(t.id)}">الكل</a>
        ${subs.map((x) => `<a class="chip ${sub === x.id ? "on" : ""}" href="#/space/${esc(t.id)}?sub=${esc(x.id)}">${esc(x.name)}${count(x.id) ? ` <small>(${arNum(count(x.id))})</small>` : ""}</a>`).join("")}
      </nav>` : ""}
      ${t.id === "quran" && !sub ? `<div id="tlwBox"></div>` : ""}
      ${ser.length ? `<h2 class="sec-title">السلاسل وقوائم التشغيل</h2><div class="topic-grid mb">${ser.map(seriesCard).join("")}</div>` : ""}
      ${block("الدروس المرئية والصوتية", singles.filter((i) => i.type === "video" || i.type === "audio"))}
      ${block("المقالات والمواد المكتوبة", singles.filter((i) => i.type === "text"))}
      ${block("الملفات التعليمية", singles.filter((i) => i.type === "file"))}
      ${!ser.length && !singles.length && !(t.id === "quran" && !sub) ? `<div class="empty">لم يُضف محتوى ${subObj ? "لهذا الباب" : "لهذا القسم"} بعد، وسيُضاف قريبًا بإذن الله.</div>` : ""}
    </section>`;
  }

  /* الدورة المرتبطة بقائمة تشغيل (إن وُجدت) — رابط إلى «الدورات المتاحة» دون نظام الاختبار هنا */
  const courseLink = (c) => `
    <div class="course-link">
      <span>${ic("award")}</span>
      <span><b>تريد اختبارًا وشهادة؟</b><small>لهذه الدروس دورة في «الدورات المتاحة» فيها التسجيل والاختبارات والشهادة.</small></span>
      <a class="btn sm" href="#/courses/${esc(c.id)}">صفحة الدورة ←</a>
    </div>`;

  /* ---------------- السلاسل وقوائم التشغيل وبطاقة الدرس ---------------- */
  const seriesCard = (s) => {
    const pls = playlistsOf(s.id);
    return `
    <a class="topic-card ser-card" href="#/series/${s.id}">
      ${coverImg(seriesCover(s))}
      <span class="topic-body">
        <span class="topic-ic" aria-hidden="true">${ic("scroll")}</span>
        <b>${esc(s.name)}</b>
        <small>${s.matn ? esc(s.matn) + " · " : ""}${arNum(pls.length)} قوائم · ${arNum(lessonsIn(s.id))} درسًا</small>
        <span class="topic-go">تصفّح ←</span>
      </span>
    </a>`;
  };

  const verseTag = (l) => verseCount(l.verses)
    ? `<span class="verse-tag">الأبيات ${arNum(l.verses.from)} إلى ${arNum(l.verses.to)}</span>` : "";

  function viewSeries(sid) {
    const s = seriesOf(sid);
    if (!s) return viewNotFound();
    const cat = catOf(s.cat);
    const pls = playlistsOf(s.id);
    return `
    ${pageHead(s.name, s.desc, [["فضاء الطلاب", "#/space"], [cat.name, "#/space/" + cat.id], [s.name]], s.name, { k: "series:" + s.id, href: "#/series/" + s.id, title: s.name, sub: cat.name, kind: "series" })}
    <section class="wrap section detail">
      <div class="detail-main">
        <h2 class="sec-title">قوائم التشغيل</h2>
        ${pls.length ? `<div class="topic-grid two">${pls.map((c) => {
          const verses = c.lessons.reduce((n, l) => n + verseCount(l.verses), 0);
          return `<a class="topic-card" href="#/playlist/${c.id}">
            ${coverImg(courseCover(c))}
            <span class="topic-body">
              <span class="topic-ic" aria-hidden="true">${ic("play")}</span>
              <b>${esc(c.title)}</b>
              <small>${arNum(c.lessons.length)} حلقات${verses ? ` · ${arNum(verses)} بيتًا` : ""}</small>
              <span class="topic-go">تصفّح ←</span>
            </span>
          </a>`; }).join("")}</div>` : `<div class="empty">لا توجد قوائم تشغيل في هذه السلسلة بعد.</div>`}
      </div>
      <aside class="detail-side">
        <div class="box">
          <dl class="meta">
            <dt>القسم العلمي</dt><dd>${catIc(cat.id)} ${esc(cat.name)}</dd>
            ${s.matn ? `<dt>المتن</dt><dd>${esc(s.matn)}</dd>` : ""}
            ${s.author ? `<dt>المؤلف</dt><dd>${esc(s.author)}</dd>` : ""}
            <dt>نوع المتن</dt><dd>${s.nazm ? "منظومة (تُشرح بالأبيات)" : "منثور"}</dd>
            <dt>الدروس</dt><dd>${arNum(lessonsIn(s.id))}</dd>
          </dl>
        </div>
      </aside>
    </section>`;
  }

  function viewPlaylist(cid) {
    const c = course(cid);
    if (!c) return viewNotFound();
    const s = seriesOf(c.series) || { name: "—", cat: "fiqh" };
    const cat = catOf(s.cat);
    const u = me();
    const enrolled = u && u.enrolled[c.id];
    const t = teacher(c.teacher);
    return `
    ${pageHead(c.title, c.desc, [["فضاء الطلاب", "#/space"], [cat.name, "#/space/" + cat.id], [s.name, s.id ? "#/series/" + s.id : null], [c.title]], c.title + " — " + s.name, { k: "pl:" + c.id, href: "#/playlist/" + c.id, title: c.title, sub: s.name, kind: "playlist" })}
    <section class="wrap section detail">
      <div class="detail-main">
        <div class="box">
          <h3>دروس قائمة التشغيل</h3>
          <ol class="lessons">
            ${c.lessons.map((l) => `<li class="open"><a href="#/lesson/${c.id}/${l.id}">
              <span class="num">${pad2(l.num)}</span>
              <span class="lt"><b>${esc(l.topic)}</b><small class="muted">${esc(l.title)} ${verseTag(l)}</small></span>
              <span class="muted">${esc(l.duration)}</span></a></li>`).join("") || `<li class="muted">لا توجد دروس بعد.</li>`}
          </ol>
        </div>
      </div>
      <aside class="detail-side">
        <div class="box">
          <dl class="meta">
            <dt>السلسلة</dt><dd>${esc(s.name)}</dd>
            <dt>المعلم</dt><dd>${esc(t ? t.name : "—")}</dd>
            <dt>المستوى</dt><dd>${esc(c.level)}</dd>
            <dt>الدروس</dt><dd>${arNum(c.lessons.length)}</dd>
          </dl>
          <p class="note">ⓘ الدروس متاحة للجميع دون تسجيل.</p>
          ${shareButtons(c.title + " — " + s.name)}
        </div>
        ${programsWithPlaylist(c.id).slice(0, 1).map(courseLink).join("")}
        <div>
        </div>
      </aside>
    </section>`;
  }

  /* بطاقة بيانات الدرس (تُستخدم في المكتبة وفضاء الطلاب) */
  function lessonSheet(c, l) {
    const s = seriesOf(c.series) || {};
    const vc = verseCount(l.verses);
    const id = ytId(l.video);
    const rows = [
      ["عنوان الدرس", esc(l.title)],
      ["موضوع الدرس", esc(l.topic)],
      ["رقم الحلقة", `<span class="num-pill">${pad2(l.num)}</span>`],
      ["المدرّس", esc((teacher(c.teacher) || {}).name || "—")],
      ...(vc ? [
        ["عدد الأبيات", versesWord(vc)],
        ["بداية الأبيات", "البيت " + pad2(l.verses.from)],
        ["نهاية الأبيات", "البيت " + pad2(l.verses.to)],
      ] : []),
      ...(s.matn ? [["المتن", esc(s.matn)]] : []),
      ["مدة الدرس", esc(l.duration || "—")],
      ["رابط الفيديو", id ? `<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">مشاهدة الدرس ↗</a>` : `<span class="muted">لم يُربط بعد</span>`],
      ...(l.audio ? [["التسجيل الصوتي", `<a href="${esc(l.audio)}" target="_blank" rel="noopener">استماع أو تنزيل ↗</a>`]] : []),
      ["صورة الدرس", l.image ? (vc ? "صفحة الأبيات المشروحة (أدناه)" : "صفحة من المتن (أدناه)") : `<span class="muted">لا توجد</span>`],
    ];
    return `
      <div class="box sheet">
        <h3>📚 بطاقة بيانات الدرس</h3>
        <table class="datasheet"><thead><tr><th>البيان</th><th>التفاصيل</th></tr></thead>
          <tbody>${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("")}</tbody></table>
      </div>
      ${l.image ? `<figure class="box lesson-figure"><button type="button" class="fig-btn" data-zoom aria-label="تكبير الصورة"><img src="${esc(l.image)}" alt="صورة الدرس: ${esc(l.topic)}"></button>
        <figcaption>${vc ? `صفحة الأبيات ${arNum(l.verses.from)} إلى ${arNum(l.verses.to)}` : "صورة الدرس"} · اضغط للتكبير</figcaption></figure>` : ""}`;
  }

  function lessonNotes(l) {
    if (!hasNotes(l)) return "";
    return `
      <section class="box notes">
        <h3>الفوائد والتنبيهات العلمية</h3>
        <div class="notes-grid">
          ${NOTE_SECTIONS.map(([k, label, icon]) => {
            const items = (l.notes && l.notes[k]) || [];
            if (!items.length) return "";
            const body = k === "definitions"
              ? `<dl class="defs">${items.map((d) => `<dt>${esc(d.term)}</dt><dd>${esc(d.def)}</dd>`).join("")}</dl>`
              : `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
            return `<div class="note-block n-${k}"><h4><span>${icon}</span>${label}</h4>${body}</div>`;
          }).join("")}
        </div>
      </section>`;
  }

  /* الحلقة: فيديو يوتيوب، أو تسجيل صوتي، أو كلاهما */
  const audioBlock = (l) => !l.audio ? "" : `<div class="audio-box"><div class="disc">♪</div><div><strong>${esc(lessonName(l))}</strong><small>التسجيل الصوتي للحلقة</small>${EMBED_OK ? `<audio controls preload="none" src="${esc(l.audio)}"></audio>` : `<a class="btn sm" href="${esc(l.audio)}" target="_blank" rel="noopener">▶ استماع</a>`}</div></div>`;
  const lessonMain = (c, l) => `
    ${l.audio && !l.video ? "" : videoBlock(l.video, lessonName(l))}
    ${audioBlock(l)}
    <div class="box">
      <h3>ملخص الدرس</h3>
      <p>${esc(l.summary || "أهم المسائل التي تناولها الشيخ في هذا الدرس ستُضاف قريبًا.")}</p>
    </div>
    ${lessonNotes(l)}`;

  function viewLessonPublic(cid, lid) {
    const c = course(cid);
    if (!c) return viewNotFound();
    const i = c.lessons.findIndex((l) => l.id === lid);
    if (i < 0) return viewNotFound();
    const l = c.lessons[i];
    const s = seriesOf(c.series) || { name: "—", cat: "fiqh" };
    const cat = catOf(s.cat);
    const prev = c.lessons[i - 1], next = c.lessons[i + 1];
    const u = me();
    rememberLast({ href: `#/lesson/${c.id}/${l.id}`, title: lessonName(l), sub: `${s.name} — ${c.title}`, audio: !!l.audio });
    return `
    ${pageHead(lessonName(l), `${s.name} — ${c.title}`, [["فضاء الطلاب", "#/space"], [cat.name, "#/space/" + cat.id], [s.name, s.id ? "#/series/" + s.id : null], [c.title, "#/playlist/" + c.id], [l.title]], lessonName(l) + " — " + s.name, { k: "lesson:" + c.id + "/" + l.id, href: `#/lesson/${c.id}/${l.id}`, title: lessonName(l), sub: `${s.name} — ${c.title}`, kind: l.audio && !l.video ? "audio" : "lesson" })}
    <section class="wrap section detail">
      <div class="detail-main">
        ${lessonMain(c, l)}
        <div class="lesson-actions">
          ${prev ? `<a class="btn ghost" href="#/lesson/${c.id}/${prev.id}">→ ${esc(prev.title)}</a>` : `<span></span>`}
          ${(() => { const pg = u && programsWithPlaylist(c.id).find((x) => u.enrolled[x.id]);
            return pg ? `<a class="btn" href="#/student/lesson/${esc(pg.id)}/${l.id}">سجّل إنجازه في دورتي</a>` : `<a class="btn ghost" href="#/playlist/${c.id}">${ic("layers")} كل الحلقات</a>`; })()}
          ${next ? `<a class="btn ghost" href="#/lesson/${c.id}/${next.id}">${esc(next.title)} ←</a>` : `<span></span>`}
        </div>
      </div>
      <aside class="detail-side sheet-side">${lessonSheet(c, l)}</aside>
    </section>`;
  }

  /* ---------------- فضاء الطلاب ---------------- */
  /* نماذج الدخول والتسجيل المختصرة — تُستخدم في صفحة الطلاب وفي النافذة المنبثقة */
  let preferLogin = false; // بعد «ادخل بحساب آخر» يُفتح نموذج الدخول لا التسجيل
  const authForms = (startOnRegister) => {
    const open = regOpen();
    const last = me() ? null : getLast();
    const reg = open && startOnRegister && !last && !preferLogin;
    preferLogin = false;
    return `
        <div class="tabs" role="tablist">
          <button type="button" class="tab ${reg ? "" : "on"}" data-tab="login" role="tab">لديّ حساب</button>
          <button type="button" class="tab ${reg ? "on" : ""}" data-tab="register" role="tab">حساب جديد</button>
        </div>
        <form class="form" data-form="login" data-pane="login" ${reg ? "hidden" : ""}>
          ${last ? `
          <div class="welcome-back">
            <span class="avatar" aria-hidden="true">${esc(last.name.trim()[0])}</span>
            <span><b>مرحبًا بعودتك، ${esc(last.name.split(" ")[0])}</b><small>حسابك محفوظ على هذا الجهاز</small></span>
          </div>
          <input type="hidden" name="remembered" value="1">
          <input type="hidden" name="remember" value="1">
          <label>كلمة المرور${pwInput("password", "current-password", "autofocus")}</label>
          <button class="btn block">دخول</button>
          ${forgotHelp}
          <button type="button" class="link small center-text" data-forget-last>لستَ ${esc(last.name.split(" ")[0])}؟ ادخل بحساب آخر</button>` : `
          <label>رقم الهاتف<input name="contact" required autocomplete="username" dir="ltr" placeholder="22 33 44 55"></label>
          <label>كلمة المرور${pwInput("password", "current-password")}</label>
          <label class="check remember"><input type="checkbox" name="remember" checked> تذكّرني على هذا الجهاز <small class="muted">(لا تفعّله على جهاز مشترك)</small></label>
          <button class="btn block">دخول</button>
          ${forgotHelp}`}
        </form>
        <form class="form" data-form="register" data-pane="register" ${reg ? "" : "hidden"}>
          ${open ? `
          <label>الاسم الكامل<input name="name" required minlength="3" autocomplete="name"></label>
          <label>رقم الهاتف<input type="tel" name="phone" required inputmode="tel" autocomplete="tel" dir="ltr" placeholder="22 33 44 55"></label>
          <label>كلمة المرور <small class="muted">(6 أحرف أو أرقام على الأقل)</small>${pwInput("password", "new-password", 'minlength="6"')}</label>
<label class="check remember"><input type="checkbox" name="remember" checked> تذكّرني على هذا الجهاز <small class="muted">(لا تفعّله على جهاز مشترك)</small></label>
          <button class="btn block">أنشئ حسابي وابدأ ←</button>
          <p class="muted small center-text">مجاني بالكامل · تدخل لاحقًا برقم هاتفك</p> ` : `
          <div class="empty small">التسجيل مغلق حاليًا، وسيُعلَن عن موعد فتحه.<br>يمكنك تصفّح المكتبة والدروس بحرية، ومن لديه حساب يستطيع الدخول.</div>`}
        </form>`;
  };

  /* نافذة تسجيل سريعة فوق الصفحة الحالية، دون مغادرتها */
  let modalCid = null;
  function openAuthModal(cid) {
    closeAuthModal();
    modalCid = cid || null;
    const c = cid && program(cid);
    const box = document.createElement("div");
    box.className = "modal-back";
    box.innerHTML = `
      <div class="modal auth" role="dialog" aria-modal="true" aria-labelledby="authTitle">
        <button type="button" class="modal-close" data-close-modal aria-label="إغلاق">✕</button>
        <h2 id="authTitle">${c ? `الالتحاق بدورة «${esc(c.title)}»` : "سجّل في المعهد"}</h2>
        <p class="muted">${c ? "الالتحاق بالدورات يتطلب حسابًا: ادخل أو أنشئ حسابك، ثم يُرسل طلبك إلى إدارة المعهد." : getLast() ? "ادخل بكلمة مرورك لتتابع." : regOpen() ? "خطوة واحدة وتبدأ مباشرة." : "سجّل الدخول بحسابك لمتابعة دراستك."}</p>
        ${authForms(true)}
      </div>`;
    document.body.appendChild(box);
    document.body.classList.add("modal-open");
    const first = box.querySelector("form:not([hidden]) input");
    if (first) first.focus();
  }
  function closeAuthModal() {
    const m = $(".modal-back");
    if (m) m.remove();
    document.body.classList.remove("modal-open");
  }

  /* تنبيه عندما لا يسمح المتصفح بحفظ الحساب (تصفح خاص، أو حظر ملفات تعريف الارتباط) */
  function renderStorageWarn() {
    if (MH.storageOK || $("#storageWarn")) return;
    $(".site-header").insertAdjacentHTML("afterend", `<div id="storageWarn" role="alert"><div class="wrap">
      ⚠️ <b>متصفحك لا يحفظ بيانات هذا الموقع</b>، فلن يبقى دخولك ولا حسابك ولا تقدّمك بعد إغلاق الصفحة.
      السبب غالبًا: <b>التصفح الخاص</b> أو <b>حظر ملفات تعريف الارتباط</b>. افتح الموقع في نافذة عادية في Safari أو Chrome.</div></div>`);
  }

  /* شريط «باب التسجيل مفتوح» أعلى الموقع للزوار */
  function renderRegBar(area) {
    let bar = $("#regBar");
    let hidden = false;
    try { hidden = sessionStorage.getItem("mahajja-regbar") === "x"; } catch (e) { /* */ }
    const show = regOpen() && !me() && !hidden && area !== "student" && !document.body.classList.contains("gated");
    if (!show) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "regBar";
      $(".site-header").insertAdjacentElement("afterend", bar);
    }
    bar.innerHTML = `<div class="wrap reg-bar-inner">
      <span><i class="reg-ic">${ic("pen")}</i><b>باب التسجيل مفتوح</b><small class="reg-note"> — ${esc(/مفتوح في جميع الدورات/.test(state.settings.regNote || "") ? "إنشاء الحساب مجاني، والالتحاق بالدورات بعد موافقة الإدارة" : state.settings.regNote || "")}</small></span>
      <button type="button" class="btn sm" data-signup>سجّل الآن</button>
      <button type="button" class="reg-bar-x" data-hide-regbar aria-label="إخفاء">✕</button></div>`;
  }

  let gateNext = "";
  function viewGate() {
    const build = (document.querySelector('meta[name="build"]') || {}).content;
    return `
    <section class="gate">
      <div class="gate-card">
        <img class="gate-logo" src="assets/logo-mahajja.png" alt="شعار معهد المحجة البيضاء" width="88" height="88">
        <h1>${esc(SITE.name)}</h1>
        <p class="gate-slogan">«${esc(SITE.slogan)}»</p>
        <div class="auth">${authForms(regOpen())}<p class="reg-about">${esc(SITE.mission)}</p></div>
        <button type="button" class="btn ghost block gate-guest" data-guest>الدخول كزائر</button>
        <p class="muted small center-text gate-links"><a href="#/support">🤲 ادعم المعهد</a> · <a href="#/verify">التحقق من شهادة</a></p>
        <p class="muted small center-text" data-ver-tap>الإصدار <bdi dir="ltr">${esc(build && build !== "__BUILD__" ? build : "محلي")}</bdi></p>
      </div>
    </section>`;
  }

  function viewAuth() {
    const pending = state.pendingEnroll && program(state.pendingEnroll);
    return `
    ${pageHead("حسابي", regOpen() ? "إنشاء الحساب مجاني: الاسم ورقم الهاتف وكلمة مرور. ثم تطلب الالتحاق بالدورة، وتبدأ بعد موافقة الإدارة." : "حساب واحد يحفظ تقدّمك في الدروس ونتائج اختباراتك وشهاداتك.", [["الرئيسية", "#/"], ["حسابي"]])}
    <section class="wrap section">
      <div class="auth">
        ${pending ? `<div class="pending">📌 بعد الدخول يُرسل طلب التحاقك بدورة «${esc(pending.title)}» إلى الإدارة.</div>` : ""}
        <ol class="steps" aria-label="خطوات البدء">
          <li><b>١</b>أنشئ حسابك</li><li><b>٢</b>اطلب الالتحاق بدورة</li><li><b>٣</b>بعد القبول تابع الدروس</li><li><b>٤</b>اختبر واحصل على شهادتك</li>
        </ol>
        ${authForms(!!pending || regOpen())}
        <p class="note">ⓘ حسابك وتقدّمك في الدروس محفوظان في خادم المنصة، فتدخل بهما من أي جهاز.</p>
      </div>
    </section>
    ${moreList()}`;
  }

  /* «المزيد»: كل ما ليس في الشريط السفلي، في مكان واحد داخل «حسابي» */
  /* جهاز دخل منه عضو إدارة (علامة تضعها لوحة الإدارة، وتُزال عند الخروج): يظهر عليه سطر «لوحة الإدارة» */
  const staffDevice = () => { try { return localStorage.getItem("mahajja-staff-dev") === "1" || !!localStorage.getItem("mahajja-auth-admin"); } catch (e) { return false; } };
  const moreList = () => `
    <section class="wrap section narrow more-list">
      <h2 class="sub-title">المزيد</h2>
      <div class="set-group">
        ${currentStaff() || staffDevice() ? `<a class="set-row set-link" href="admin/#/overview"><span>🛡️ لوحة الإدارة<small>تظهر لأعضاء الإدارة فقط</small></span><i>‹</i></a>` : ""}
        <a class="set-row set-link" href="#/settings"><span>⚙️ الإعدادات<small>الوضع الليلي، حجم الخط، سرعة الصوت</small></span><i>‹</i></a>
        <a class="set-row set-link" href="#/verify"><span>🏅 التحقق من شهادة</span><i>‹</i></a>
        <a class="set-row set-link" href="#/about"><span>ℹ️ عن المنصة</span><i>‹</i></a>
        <a class="set-row set-link" href="#/" data-show-install><span>📲 تثبيت التطبيق على الهاتف</span><i>‹</i></a>
      </div>
    </section>`;

  const studentNav = (active) => `
    <nav class="subnav wrap">
      ${[["dash", "#/student", "لوحتي"], ["certs", "#/student/certificates", "الشهادات"], ["account", "#/student/account", "بياناتي"]]
        .map(([k, h, t]) => `<a href="${h}" class="${active === k ? "on" : ""}">${t}</a>`).join("")}
      <button type="button" class="btn sm ghost logout-btn" data-logout>تسجيل الخروج ⎋</button>
    </nav>`;

  function viewAccount() {
    const u = me();
    return `
    ${pageHead("حسابي", "بياناتك في المعهد، وتستطيع تعديلها في أي وقت.", [["حسابي", "#/student"], ["حسابي"]])}
    ${studentNav("account")}
    <section class="wrap section narrow">
      ${u.mustChangePw ? `<div class="pending">🔑 كلمة مرورك الحالية مؤقتة من الإدارة؛ اختر كلمة مرور جديدة بالأسفل.</div>` : ""}
      <form class="box form" data-form="profile">
        <h3>بياناتي <span class="tag role-tag role-student">حساب طالب</span></h3>
        <label>الاسم الكامل<input name="name" required minlength="3" value="${esc(u.name)}" autocomplete="name"></label>
        <div class="row">
          <label>رقم الهاتف<input type="tel" name="phone" required inputmode="tel" dir="ltr" value="${esc(u.phone || "")}" autocomplete="tel"></label>
          <label>البريد الإلكتروني <small class="muted">(اختياري)</small><input type="email" name="email" dir="ltr" value="${esc(realEmail(u.email))}" autocomplete="email"></label>
        </div>
        <button class="btn">حفظ البيانات</button>
        <p class="muted small">تدخل إلى حسابك برقم هاتفك. عضو منذ ${fmtDate(u.joined)}.</p>
      </form>
      <form class="box form" data-form="changePw">
        <h3>تغيير كلمة المرور</h3>
        ${u.mustChangePw ? "" : `<label>كلمة المرور الحالية${pwInput("current", "current-password")}</label>`}
        <div class="row">
          <label>كلمة المرور الجديدة${pwInput("next", "new-password", 'minlength="6"')}</label>
          <label>تأكيدها${pwInput("confirm", "new-password", 'minlength="6"')}</label>
        </div>
        <button class="btn">تغيير كلمة المرور</button>
      </form>
      <div class="box account-out">
        <div><b>تسجيل الخروج</b><p class="muted small">${isLast(u) ? "هذا الجهاز يتذكر حسابك، فتعود بكلمة المرور فقط. إن كان الجهاز مشتركًا فاختر «الخروج ونسيان هذا الجهاز»." : "هذا الجهاز لا يحفظ حسابك؛ تعود برقمك أو بريدك وكلمة المرور."}</p></div>
        <div class="actions">
          <button type="button" class="btn ghost logout-block" data-logout>تسجيل الخروج ⎋</button>
          ${isLast(u) ? `<button type="button" class="btn ghost logout-block" data-logout-forget>الخروج ونسيان هذا الجهاز</button>` : ""}
        </div>
      </div>
    </section>`;
  }

  /* تنبيه «صدرت نتيجتك»: يظهر للطالب حتى يفتح النتيجة */
  const SEEN_KEY = "mahajja-seen-results";
  const seenResults = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}"); } catch (e) { return {}; } };
  const markSeen = (cid, r) => { try { const s = seenResults(); s[cid] = r.date + "|" + r.attempts; localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) { /* */ } };
  function resultNotice(u) {
    const seen = seenResults();
    const fresh = Object.entries(u.results || {}).filter(([k, r]) => !k.includes("@") && r && r.published && program(k) && seen[k] !== r.date + "|" + r.attempts);
    if (!fresh.length) return "";
    return `<section class="wrap section">${fresh.map(([k, r]) => `<a class="result-notice ${passed(r) ? "ok" : "bad"}" href="#/student/quiz/${esc(k)}">
      <span aria-hidden="true">📣</span><span><b>صدرت نتيجتك في الامتحان النهائي لدورة «${esc(program(k).title)}»</b><small>اضغط لعرض درجتك${passed(r) ? " وشهادتك" : ""}</small></span><span class="btn sm">عرض ←</span></a>`).join("")}</section>`;
  }

  function viewStudentDash() {
    const u = me();
    if (Object.values(u.results || {}).some((r) => r && r.pending) && MH.cloud.refreshMyResults)
      MH.cloud.refreshMyResults().then((ch) => { if (ch && location.hash.replace(/\/$/, "") === "#/student") route(); });
    const mine = programs().filter((c) => u.enrolled[c.id]);
    const waiting = programs().filter((c) => !u.enrolled[c.id] && (state.myRequests || {})[c.id] === "pending");
    const doneLessons = mine.reduce((s, c) => s + (u.enrolled[c.id] || []).length, 0);
    const certs = Object.entries(u.results).filter(([k, r]) => !k.includes("@") && passed(r) && program(k)).length;
    /* كل نتائج الطالب: الاختبارات المرحلية والامتحانات النهائية */
    const resRows = Object.entries(u.results).map(([k, r]) => {
      const [pid, unit] = k.split("@");
      const pg = program(pid);
      if (!pg || !r) return "";
      const pl = unit && (pg.units || []).find((x) => x.id === unit);
      return `<tr><td>${esc(pg.title)}</td><td>${unit ? "تدريب الوحدة: " + esc(pl ? pl.title : unit) : "الامتحان النهائي"}</td><td>${r.pending ? "—" : `${MH.gradeTxt(r)}`}</td><td>${r.pending ? `<span class="tag soft">بانتظار نشر النتيجة</span>` : passed(r) ? `<span class="tag ok">ناجح</span>` : `<span class="tag bad">لم ينجح</span>`}</td><td class="nowrap">${fmtDate(r.date)}</td></tr>`;
    }).join("");
    return `
    ${pageHead("مرحبًا، " + u.name, "تابع رحلتك العلمية خطوة بخطوة.", [["الرئيسية", "#/"], ["حسابي"]])}
    ${studentNav("dash")}
    ${u.mustChangePw ? `<section class="wrap section"><div class="pending">🔑 دخلتَ بكلمة مرور مؤقتة من الإدارة. <a href="#/student/account">غيّرها الآن من «حسابي»</a></div></section>` : ""}
    ${resultNotice(u)}
    ${continueCard(u) ? `<section class="wrap section">${continueCard(u)}</section>` : ""}
    <section class="wrap section">
      <div class="stats small">
        <div><b>${arNum(mine.length)}</b><span>دورات مسجلة</span></div>
        <div><b>${arNum(doneLessons)}</b><span>دروس مكتملة</span></div>
        <div><b>${arNum(Object.keys(u.results).filter((k) => program(k.split("@")[0])).length)}</b><span>اختبارات منجزة</span></div>
        <div><b>${arNum(certs)}</b><span>شهادات</span></div>
      </div>
    </section>
    <section class="wrap section">
      ${waiting.length ? `<h2 class="sec-title">طلبات قيد المراجعة</h2><div class="grid three mb">${waiting.map((c) => courseCard(c, u)).join("")}</div>` : ""}
      <h2 class="sec-title">دوراتي</h2>
      ${mine.length ? `<div class="grid three">${mine.map((c) => courseCard(c, u)).join("")}</div>`
        : `<div class="empty"><b>ابدأ رحلتك باختيار دورة</b><br>افتح الدورة واضغط «طلب الالتحاق»، وبعد موافقة الإدارة تبدأ الدروس.</div>
           <div class="grid three mt">${programs().filter((c) => !u.enrolled[c.id]).slice(0, 3).map((c) => courseCard(c, u)).join("")}</div>`}
    </section>
    ${resRows ? `<section class="wrap section">
      <h2 class="sec-title">نتائجي في الاختبارات</h2>
      <div class="box"><div class="table-wrap"><table><thead><tr><th>الدورة</th><th>الاختبار</th><th>النتيجة</th><th>الحالة</th><th>التاريخ</th></tr></thead><tbody>${resRows}</tbody></table></div></div>
    </section>` : ""}
    ${waNumber() ? `<section class="wrap section narrow-btn">${waBtn(`السلام عليكم، أنا ${u.name} من طلاب منصة المحجة البيضاء.`)}</section>` : ""}
    ${moreList()}
    <section class="wrap section mobile-only">
      <button type="button" class="btn block ghost logout-block" data-logout>تسجيل الخروج ⎋</button>
    </section>`;
  }

  function viewStudentCourses() {
    const u = me();
    return `
    ${pageHead("الدورات المتاحة", "دورات منظمة بالتسجيل والمتابعة والاختبارات والشهادات.", [["الرئيسية", "#/"], ["الدورات المتاحة"]])}
    <section class="wrap section">
      ${(() => { const all = programs();
        const groups = [...new Set(all.map((c) => c.topic))];
        return groups.map((tid) => `<h2 class="sec-title">${esc(catOf(tid).name)}</h2><div class="grid three mb">${all.filter((c) => c.topic === tid).map((c) => courseCard(c, u)).join("")}</div>`).join("")
          || `<div class="empty">لا توجد دورات متاحة حاليًا.</div>`; })()}
    </section>
    ${state.announcements.length ? `<section class="wrap section">
      <h2 class="sec-title">إعلانات المعهد</h2>
      <div class="ann-list">${[...state.announcements].sort((a, b) => (b.pinned - a.pinned) || b.date.localeCompare(a.date)).slice(0, 4).map(annItem).join("")}</div>
    </section>` : ""}`;
  }

  function viewCourseInfo(id) {
    const c = program(id);
    if (!c || c.hidden) return viewNotFound();
    const u = me();
    const js = joinState(u, c.id);
    const t = teacher(c.teacher);
    const action = js === "enrolled"
      ? `<a class="btn block" href="#/student/course/${esc(c.id)}">متابعة الدراسة ←</a>`
      : js === "pending"
        ? `<div class="pending">⏳ طلب التحاقك قيد المراجعة لدى إدارة المعهد، وستظهر الدورة في «حسابي» بعد القبول.</div>`
        : `${js === "rejected" ? `<div class="pending">لم يُقبل طلبك السابق. يمكنك إعادة الطلب أو التواصل مع إدارة المعهد.</div>` : ""}
           <button class="btn block" data-enroll="${esc(c.id)}">${u ? (js === "rejected" ? "إعادة طلب الالتحاق" : "طلب الالتحاق بالدورة") : "سجّل الدخول لطلب الالتحاق"}</button>`;
    return `
    ${pageHead(c.title, c.desc, [["الرئيسية", "#/"], ["الدورات المتاحة", "#/courses"], [c.title]], null, { k: "course:" + c.id, href: "#/courses/" + c.id, title: c.title, sub: "دورة", kind: "course" })}
    <section class="wrap section detail">
      <div class="detail-main">
        ${(c.goals || []).length ? `<div class="box"><h3>${ic("check")} أهداف الدورة</h3><ul class="goals">${c.goals.map((g) => `<li>${esc(g)}</li>`).join("")}</ul></div>` : ""}
        <div class="box">
          <h3>${ic("layers")} محتوى الدورة ووحداتها</h3>
          <p class="muted small">الدروس هي حلقات فضاء الطلاب نفسها؛ يشاهدها الجميع، والملتحق بالدورة يُحتسب له إنجازه ويُختبر فيها.</p>
          ${c.units.map((pl, ui) => `
            <div class="unit">
              <h4>الوحدة ${arNum(ui + 1)}: <a href="#/playlist/${esc(pl.id)}">${esc(pl.title)}</a> <small class="muted">(${arNum(pl.lessons.length)} دروس)</small></h4>
              <ol class="lessons">${pl.lessons.map((l) => `<li class="open"><a href="#/lesson/${pl.id}/${l.id}"><span class="num">${pad2(l.num)}</span><span class="lt"><b>${esc(l.topic)}</b><small class="muted">${esc(l.title)}</small></span><span class="muted">${esc(l.duration)}</span></a></li>`).join("")}</ol>
            </div>`).join("") || `<p class="muted">تُضاف وحدات الدورة قريبًا.</p>`}
        </div>
        <div class="box">
          <h3>${ic("quiz")} الاختبارات والتقييم</h3>
          ${c.quiz.length ? `<p>امتحان نهائي من ${arNum(c.quiz.length)} أسئلة يُفتح بعد إتمام جميع الدروس، والنجاح من ٦٠٪، ويمكن إعادته.</p>` : `<p class="muted">لم يُضف امتحان هذه الدورة بعد.</p>`}
        </div>
        <div class="box">
          <h3>${ic("award")} شروط التسجيل والشهادة</h3>
          <ul class="goals">
            <li>إنشاء حساب في المنصة وتسجيل الدخول.</li>
            <li>إرسال طلب الالتحاق وموافقة إدارة المعهد عليه.</li>
            <li>إتمام جميع دروس الدورة بالترتيب.</li>
            ${c.quiz.length ? `<li>اجتياز الامتحان النهائي بنسبة ٦٠٪ فأكثر، فتُمنح شهادة إتمام الدورة.</li>` : ""}
            ${c.conditions ? c.conditions.split("\n").filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join("") : ""}
          </ul>
        </div>
      </div>
      <aside class="detail-side">
        <div class="box">
          <dl class="meta">
            <dt>المدرّس</dt><dd>${esc(t ? t.name : "—")}</dd>
            <dt>الموضوع</dt><dd>${esc(catOf(c.topic).name)}</dd>
            ${c.level ? `<dt>المستوى</dt><dd>${esc(c.level)}</dd>` : ""}
            <dt>الوحدات</dt><dd>${arNum(c.units.length)}</dd>
            <dt>الدروس</dt><dd>${arNum(c.lessons.length)}</dd>
          </dl>
          ${action}
          <p class="note">ⓘ الالتحاق والاختبار والشهادة تتطلب حسابًا وموافقة الإدارة.</p>
          ${waBtn(`السلام عليكم، أستفسر عن دورة «${c.title}» في منصة المحجة البيضاء.${u ? " (" + u.name + ")" : ""}`, "استفسر عن الدورة عبر واتساب")}
        </div>
      </aside>
    </section>`;
  }

  function viewCourse(id) {
    const u = me();
    const c = program(id);
    if (!c) return viewNotFound();
    if (!u.enrolled[c.id]) { location.hash = "#/courses/" + c.id; return ""; }
    const done = u.enrolled[c.id];
    const p = progressOf(u, c);
    const allDone = c.lessons.every((l) => done.includes(l.id));
    const r = u.results[c.id];
    const t = teacher(c.teacher);
    return `
    ${pageHead(c.title, c.desc, [["حسابي", "#/student"], [c.title]])}
    ${studentNav("")}
    <section class="wrap section detail">
      <div class="detail-main">
        <div class="box">
          <div class="sec-row"><h3>دروس الدورة</h3><span class="muted">${arNum(done.length)} / ${arNum(c.lessons.length)}</span></div>
          <div class="bar lg"><span style="width:${p}%"></span></div>
          ${(() => { const st = nextStep(u, c); return `<a class="btn block lg mb-s" href="${st.href}">${st.kind === "lesson" ? `${st.label}: ${esc(st.lesson.topic)}` : st.label} ←</a>`; })()}
          ${(() => {
            /* القفل: الدرس يُفتح بعد الذي قبله، وأول درس في الوحدة بعد اجتياز اختبار الوحدة السابقة */
            let open = true;
            const units = c.units && c.units.length ? c.units : [{ id: "", title: "", lessons: c.lessons }];
            const html = units.map((pl, ui) => {
              const rows = pl.lessons.map((l) => {
                const isDone = done.includes(l.id);
                const unlocked = open;
                if (!isDone) open = false;
                const cls = isDone ? "done" : unlocked ? "open" : "locked";
                const badge = isDone ? "✓" : unlocked ? "▶" : "🔒";
                return `<li class="${cls}">${unlocked ? `<a href="#/student/lesson/${c.id}/${l.id}">` : `<div data-locked role="button" tabindex="0">`}
                  <span class="num">${isDone || !unlocked ? badge : pad2(l.num)}</span><span class="lt"><b>${esc(l.topic)}</b><small class="muted">${esc(l.title)} ${verseTag(l)}</small></span><span class="muted">${esc(l.duration)}</span>
                ${unlocked ? "</a>" : "</div>"}</li>`;
              }).join("");
              const st = pl.id && stageOf(c, pl.id);
              let stRow = "";
              if (st) {
                const rs = u.results[stageKey(c.id, pl.id)];
                const can = unitDone(u, c, pl);
                stRow = `<li class="${can ? (passed(rs) ? "done" : "open") : "locked"} quiz-row">${can ? `<a href="#/student/stage/${c.id}/${pl.id}">` : `<div data-locked="stage" role="button" tabindex="0">`}<span class="num">${passed(rs) ? "✓" : can ? "؟" : "🔒"}</span><span class="lt">اختبار تدريبي للوحدة${rs ? ` <small class="muted">(آخر نتيجة ${MH.gradeTxt(rs)})</small>` : ""}</span><span class="muted">${arNum(st.quiz.length)} أسئلة</span>${can ? "</a>" : "</div>"}</li>`;
              }
              return `${units.length > 1 || pl.title ? `<h4 class="unit-h">الوحدة ${arNum(ui + 1)}${pl.title ? ": " + esc(pl.title) : ""}</h4>` : ""}<ol class="lessons">${rows}${stRow}</ol>`;
            }).join("");
            const finalOpen = allDone;
            const fState = !r || canRetake(c.id, r) ? "" : r.pending ? " — بانتظار نشر النتيجة" : passed(r) ? ` — ناجح (${MH.gradeTxt(r)})` : ` — لم ينجح (${MH.gradeTxt(r)})`;
            return html + (c.quiz.length ? `<ol class="lessons"><li class="${finalOpen ? (r && !canRetake(c.id, r) ? "done" : "open") : "locked"} quiz-row">
              ${finalOpen ? `<a href="#/student/quiz/${c.id}">` : `<div data-locked="quiz" role="button" tabindex="0">`}<span class="num">${r && !canRetake(c.id, r) ? (r.pending ? "⏳" : passed(r) ? "✓" : "✗") : finalOpen ? "؟" : "🔒"}</span><span class="lt">الامتحان النهائي${fState}</span><span class="muted">${arNum(c.quiz.length)} أسئلة</span>${finalOpen ? "</a>" : "</div>"}
            </li></ol>` : "");
          })()}
          ${!allDone ? `<p class="note">ⓘ تُفتح الدروس بالترتيب. اختبار كل وحدة تدريبي اختياري، والامتحان النهائي محاولة واحدة بعد إتمام كل الدروس، وتُعلَن نتيجته بعد مراجعة الإدارة.</p>` : ""}
        </div>
      </div>
      <aside class="detail-side">
        <div class="box">
          <dl class="meta">
            <dt>الموضوع</dt><dd>${esc(catOf(c.topic).name)}</dd>
            <dt>المعلم</dt><dd>${esc(t ? t.name : "—")}</dd>
            ${c.level ? `<dt>المستوى</dt><dd>${esc(c.level)}</dd>` : ""}
            <dt>الإنجاز</dt><dd>${arNum(p)}٪</dd>
            ${r ? `<dt>نتيجة الاختبار</dt><dd>${MH.gradeTxt(r)} ${passed(r) ? "✅" : "❌"}</dd>` : ""}
          </dl>
          ${r && passed(r) ? `<a class="btn block" href="#/student/certificate/${c.id}">عرض الشهادة</a>` : ""}
          <a class="btn block ghost" href="#/courses/${esc(c.id)}">صفحة الدورة</a>
        </div>
      </aside>
    </section>`;
  }

  function viewLesson(cid, lid) {
    const u = me();
    const c = program(cid);
    if (!c || !u.enrolled[cid]) return viewNotFound();
    const i = c.lessons.findIndex((l) => l.id === lid);
    if (i < 0) return viewNotFound();
    const l = c.lessons[i];
    const done = u.enrolled[cid];
    const ui = (c.units || []).findIndex((pl) => pl.lessons.some((x) => x.id === lid));
    if (i > 0 && !done.includes(c.lessons[i - 1].id)) {
      toast("أتمّ الدرس السابق أولًا", "warn");
      location.hash = "#/student/course/" + cid;
      return "";
    }
    const isDone = done.includes(l.id);
    const next = c.lessons[i + 1];
    u.last = { cid, lid, at: today() }; save();
    const nextHref = next ? `#/student/lesson/${c.id}/${next.id}` : `#/student/course/${c.id}`;
    return `
    ${pageHead(lessonName(l), `${arNum(i + 1)} من ${arNum(c.lessons.length)} — ${c.title}`, [["حسابي", "#/student"], [c.title, "#/student/course/" + c.id], [l.title]], (() => { const pl = (c.units || []).find((x) => x.lessons.some((y) => y.id === l.id)); return pl ? [lessonName(l) + " — " + c.title, `#/lesson/${pl.id}/${l.id}`] : null; })())}
    <section class="wrap section detail">
      <div class="detail-main">
        ${lessonMain(c, l)}
        <div class="lesson-actions">
          ${i > 0 ? `<a class="btn ghost" href="#/student/lesson/${c.id}/${c.lessons[i - 1].id}">→ الدرس السابق</a>` : `<span></span>`}
          ${isDone
            ? `<a class="btn" href="${nextHref}">${next ? "الدرس التالي ←" : "إلى صفحة الدورة ←"}</a>`
            : `<button class="btn" data-complete="${c.id}|${l.id}" data-go="${nextHref}">✓ أتممتُ الدرس${next ? "، التالي ←" : "، إلى صفحة الدورة ←"}</button>`}
          <a class="btn ghost" href="#/student/course/${c.id}">قائمة الدروس</a>
        </div>
        ${isDone ? `<p class="done-note">✓ أتممتَ هذا الدرس</p>` : ""}
      </div>
      <aside class="detail-side sheet-side">${lessonSheet(c, l)}</aside>
    </section>`;
  }

  /* موعد المحاولة التالية بصيغة مقروءة */
  const fmtWait = (d) => { const h = Math.max(1, Math.ceil((d - new Date()) / 3600000)); return (h >= 2 ? arNum(h) + " ساعة" : "ساعة") + " — " + d.toLocaleString("ar", { weekday: "long", hour: "numeric", minute: "2-digit" }); };
  function viewQuiz(cid, params, unit) {
    const u = me();
    const c0 = program(cid);
    if (!c0 || !u.enrolled[cid]) return viewNotFound();
    /* الاختبار المرحلي لوحدة، أو الامتحان النهائي للدورة */
    const pl = unit ? (c0.units || []).find((x) => x.id === unit) : null;
    const st = pl && stageOf(c0, unit);
    if (unit && !st) return viewNotFound();
    const c = unit ? Object.assign({}, c0, { quiz: st.quiz }) : c0;
    const key = unit ? stageKey(cid, unit) : cid;
    const base = unit ? `#/student/stage/${cid}/${unit}` : `#/student/quiz/${cid}`;
    if (unit ? !unitDone(u, c0, pl) : !c0.lessons.every((l) => u.enrolled[cid].includes(l.id))) { toast(unit ? "أتمّ دروس الوحدة أولًا ليُفتح اختبارها" : "أتمّ جميع الدروس أولًا ليُفتح الاختبار", "warn"); location.hash = "#/student/course/" + cid; return ""; }
    const r = u.results[key];
    /* النهائي: محاولة واحدة؛ النتيجة بعد نشرها، والإعادة بإذن الإدارة. التدريبي: نتيجة فورية وإعادة متاحة */
    const retake = !unit && canRetake(cid, r);
    if (!unit && r && r.pending) {
      MH.cloud.refreshMyResults && MH.cloud.refreshMyResults().then((ch) => { if (ch && location.hash.startsWith("#/student/quiz/" + cid)) route(); });
      return `${pageHead("الامتحان النهائي", c.title, [["حسابي", "#/student"], [c.title, "#/student/course/" + c.id], ["الامتحان النهائي"]])}
      <section class="wrap section narrow">
        <div class="result pending-result"><b>⏳</b><span>تم تسليم إجاباتك بتاريخ ${fmtDate(r.date)}. تُعلَن النتيجة بعد مراجعتها من إدارة المعهد، وتظهر هنا وفي «حسابي».</span></div>
        <div class="actions"><a class="btn ghost" href="#/student/course/${c.id}">صفحة الدورة</a></div>
      </section>`;
    }
    const review = r && r.answers && !retake && (!unit || !params.get("retry"));
    if (!unit && r && r.published) markSeen(cid, r);
    const head = pageHead(unit ? "اختبار تدريبي للوحدة" : "الامتحان النهائي", `${unit ? pl.title + " — " : ""}${c.title} — ${arNum(c.quiz.length)} أسئلة، والنجاح من ٦٠٪`, [["حسابي", "#/student"], [c.title, "#/student/course/" + c.id], [unit ? "اختبار الوحدة" : "الامتحان النهائي"]]);
    if (review) {
      return `${head}
      <section class="wrap section narrow">
        <div class="result ${passed(r) ? "pass" : "fail"}">
          <b>${arNum(MH.pct(r))}<small>/${arNum(100)}</small></b>
          <span><span class="res-detail">${arNum(r.score)} من ${arNum(r.total)} إجابات صحيحة</span>${passed(r) ? (unit ? "أحسنت! أتقنت هذه الوحدة." : "مبارك! نجحت في الامتحان النهائي. راجع إجاباتك أدناه.") : unit ? "لم تبلغ ٦٠٪ في هذا الاختبار التدريبي. راجع دروس الوحدة ثم أعد المحاولة." : "لم تبلغ درجة النجاح في الامتحان النهائي."}</span>
        </div>
        ${!passed(r) ? `<p class="note">ⓘ لا تُعرض الأسئلة الصحيحة والخاطئة عند الرسوب حفاظًا على نزاهة الاختبار.${unit ? "" : " الإعادة بإذن إدارة المعهد فقط؛ تواصل معها إن رغبت في محاولة جديدة."}</p>` : ""}
        <div class="actions mb">
          ${passed(r) ? (unit ? `<a class="btn" href="${nextStep(u, c0).href}">${esc(nextStep(u, c0).label)} ←</a>` : `<a class="btn" href="#/student/certificate/${c.id}">🏅 عرض الشهادة</a>`) : ""}
          ${unit ? `<a class="btn ${passed(r) ? "ghost" : ""}" href="${base}?retry=1">إعادة الاختبار التدريبي</a>` : ""}
          ${!unit && !passed(r) ? waBtn(`السلام عليكم، أرجو السماح لي بمحاولة جديدة في امتحان دورة «${c.title}».`, "اطلب محاولة جديدة عبر واتساب") : ""}
          <a class="btn ghost" href="#/student/course/${c.id}">مراجعة الدروس</a>
        </div>
        ${!passed(r) ? "" : c.quiz.map((q, qi) => {
          const chosen = r.answers[qi];
          /* نتيجة الخادم: ok لكل سؤال، والمفتاح key لا يصل إلا بعد النجاح */
          const ok = Array.isArray(r.ok) ? !!r.ok[qi] : chosen === q.answer;
          const key = Array.isArray(r.key) ? r.key[qi] : Array.isArray(r.ok) ? (ok ? chosen : null) : q.answer;
          return `<div class="box q review ${ok ? "is-ok" : "is-bad"}">
            <p class="q-title">${ok ? "✓" : "✗"} ${arNum(qi + 1)}. ${esc(q.q)}</p>
            ${q.options.map((o, oi) => `<div class="opt ${oi === key ? "right" : oi === chosen ? "wrong" : ""}">
              <span>${esc(o)}</span>${oi === key ? `<small>${oi === chosen ? "إجابتك صحيحة" : "الإجابة الصحيحة"}</small>` : oi === chosen ? `<small>إجابتك</small>` : ""}</div>`).join("")}
          </div>`; }).join("")}
      </section>`;
    }
    return `${head}
    <section class="wrap section narrow">
      ${unit ? `<p class="note">ⓘ اختبار تدريبي: تظهر نتيجتك فورًا ويمكنك إعادته، ولا يمنعك من متابعة الدروس.</p>`
        : `<p class="note warn-note">⚠️ <b>محاولة واحدة فقط.</b> راجع الدروس جيدًا قبل البدء. بعد التسليم لا يمكن تعديل الإجابات، وتُعلَن النتيجة بعد مراجعتها من إدارة المعهد. النجاح من ٦٠٪.${retake ? "<br>✅ فتحت لك الإدارة محاولة جديدة." : ""}</p>`}
      <form id="quizForm" data-course="${c.id}" data-unit="${esc(unit || "")}" class="quiz">
        ${c.quiz.map((q, qi) => `
          <fieldset class="box q">
            <legend>${arNum(qi + 1)}. ${esc(q.q)}</legend>
            ${q.options.map((o, oi) => `<label class="opt"><input type="radio" name="q${qi}" value="${oi}" required> <span>${esc(o)}</span></label>`).join("")}
          </fieldset>`).join("")}
        <p class="muted center-text" id="quizProgress">أجبت عن ٠ من ${arNum(c.quiz.length)}</p>
        <button class="btn lg block" ${unit ? "" : "data-final"}>تسليم الإجابات</button>
      </form>
    </section>`;
  }

  function viewCertificates() {
    const u = me();
    const list = Object.entries(u.results).filter(([cid, r]) => !cid.includes("@") && passed(r) && program(cid));
    return `
    ${pageHead("شهاداتي", "شهادات إتمام الدورات بعد اجتياز الاختبار النهائي.", [["حسابي", "#/student"], ["الشهادات"]])}
    ${studentNav("certs")}
    <section class="wrap section">
      ${list.length ? `<div class="grid three">${list.map(([cid, r]) => `
        <a class="card cert-card" href="#/student/certificate/${cid}">
          <div class="card-body"><span class="seal">🏅</span><h3>${esc(program(cid).title)}</h3><p class="muted">${fmtDate(r.date)} · ${MH.gradeTxt(r)}</p></div>
        </a>`).join("")}</div>`
        : `<div class="empty">لا توجد شهادات بعد. أتمّ دروس دورة واجتز اختبارها لتحصل على شهادة.</div>`}
    </section>`;
  }

  function viewCertificate(cid) {
    const u = me();
    const c = program(cid);
    const r = u.results[cid];
    if (!c || !passed(r)) return viewNotFound();
    const t = teacher(c.teacher);
    return `
    <section class="wrap section">
      <div class="certificate" id="cert">
        <div class="cert-inner">
          <p class="cert-org">${esc(SITE.name)}</p>
          <h1>شهادة إتمام</h1>
          <p>تشهد إدارة المنصة بأن الطالب/ة</p>
          <h2>${esc(u.name)}</h2>
          <p>قد أتمّ دراسة دورة</p>
          <h3>«${esc(c.title)}»</h3>
          <p>واجتاز الامتحان النهائي بدرجة ${arNum(MH.pct(r))} من ${arNum(100)} بتاريخ ${fmtDate(r.date)}</p>
          <div class="cert-sign"><div><span>المعلم</span><b>${esc(t ? t.name : "—")}</b></div><div><span>إدارة المعهد</span><b>${esc(SITE.short)}</b></div></div>
          <p class="cert-slogan">${esc(SITE.slogan)}</p>
          <small class="muted">رقم الشهادة: <bdi dir="ltr">${esc(u.id.slice(-6).toUpperCase())}-${esc(cid.toUpperCase())}</bdi> · للتحقق: ${esc(location.origin + location.pathname)}#/verify</small>
        </div>
      </div>
      <div class="actions center no-print">
        ${EMBED_OK ? `<button class="btn" onclick="window.print()">طباعة / حفظ PDF</button>` : ""}
        <a class="btn ghost" href="#/student/certificates">رجوع</a>
      </div>
    </section>`;
  }


  function viewAbout() {
    return `
    ${pageHead("عن المنصة", SITE.slogan, [["الرئيسية", "#/"], ["عن المنصة"]], SITE.name + " — «" + SITE.slogan + "»")}
    <section class="wrap section narrow prose">
      <h2>رسالتنا</h2><p>${esc(SITE.mission)}</p>
      <h2>الجهة المشرفة</h2>
      <p>منصة المحجة البيضاء من مشاريع <b>جمعية عون وسند الخيرية – موريتانيا</b>، ضمن رسالتها في دعم التعليم وكفالة الطلاب والأساتذة.</p>
      <p>ويتولى الإشراف التربوي والتعليمي على المعهد <b>لجنة التعليم</b> في الجمعية.</p>
      <h2>سبب التسمية</h2>
      <p>اسم المنصة مأخوذ من قول النبي ﷺ: ${esc(SITE.hadith)}، والمحجة هي جادّة الطريق الواضحة، فنسأل الله أن تكون هذه المنصة سبيلًا واضحًا لطلب العلم.</p>
      <h2>أقسام المنصة</h2>
      <ul>
        <li><a href="#/library"><b>المكتبة العلمية</b></a>: كتب علمية تُفتح وتُنزَّل مجانًا دون تسجيل.</li>
        <li><a href="#/space"><b>فضاء الطلاب</b></a>: دروس وسلاسل علمية مرئية وصوتية مفتوحة للجميع.</li>
        <li><a href="#/noor"><b>${esc(noor().title)}</b></a>: مشروع تربوي لبناء أسرة مسلمة واعية.</li>
        <li><a href="#/courses"><b>الدورات المتاحة</b></a>: برامج منظمة بالتسجيل والمتابعة والاختبارات والشهادات.</li>
      </ul>
    </section>`;
  }

  /* التحقق من الشهادة برقمها: يعرض اسم صاحبها ودورتها ونتيجتها فقط */
  let verifyCache = {};
  function viewVerify(params) {
    const code = (params.get("c") || "").trim().toUpperCase();
    let result = "";
    if (code) {
      const hit = verifyCache[code];
      if (hit === undefined) {
        result = `<p class="muted center-text">جارٍ التحقق…</p>`;
        MH.cloud.verifyCertificate(code)
          .then(async (r) => (r.error === "verify_unavailable" || r.error === "offline" || (r.error === undefined && !r.data) ? { data: (r.data || (await MH.certOpen(code))) || null } : r))
          .then((r) => { verifyCache[code] = r; if (location.hash.startsWith("#/verify")) route(); });
      } else if (hit.error) result = `<div class="empty">${esc(MH.cloud.msg(hit.error))}</div>`;
      else if (!hit.data) result = `<div class="result fail"><b>✗</b><span>لا توجد شهادة صادرة بهذا الرقم. تأكّد من كتابة الرقم كما في الشهادة (مثل 8D23A1-C1).</span></div>`;
      else { const d = hit.data; result = `<div class="result pass verify-ok"><b>✓</b><span>شهادة صحيحة صادرة عن ${esc(SITE.name)}</span></div>
        <div class="box"><dl class="meta">
          <dt>صاحب الشهادة</dt><dd><b>${esc(d.name)}</b></dd>
          <dt>الدورة</dt><dd>${esc(d.course)}</dd>
          <dt>النتيجة</dt><dd>${arNum(d.percent)}٪</dd>
          <dt>التاريخ</dt><dd>${fmtDate(d.date)}</dd>
          <dt>رقم الشهادة</dt><dd><bdi dir="ltr">${esc(code)}</bdi></dd>
        </dl></div>`; }
    }
    return `
    ${pageHead("التحقق من شهادة", "أدخل رقم الشهادة المكتوب أسفلها للتأكد من صحتها.", [["الرئيسية", "#/"], ["التحقق من شهادة"]])}
    <section class="wrap section narrow">
      <form class="search" id="verifyForm" role="search">
        <input name="code" dir="ltr" value="${esc(code)}" placeholder="8D23A1-C1" aria-label="رقم الشهادة" autocomplete="off" required>
        <button class="btn">تحقّق</button>
      </form>
      ${result}
    </section>`;
  }

  /* ---------------- المخطط السنوي للمعهد (معطّل للزوار: قيد النقاش) ---------------- */
  const PLAN_KIND = { study: ["📖", "دراسة"], exam: ["📝", "اختبارات"], quran: ["🏆", "مسابقة"], prep: ["🛠️", "تجهيز"], training: ["👥", "تكوين"], event: ["🎓", "حفل"] };
  const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  const monthName = (m) => { const [y, mm] = m.split("-"); return `${MONTHS[Number(mm) - 1]} ${arNum(Number(y)).replace(/[٬,]/g, "")}`; };
  const thisMonth = () => new Date().toISOString().slice(0, 7);
  const planItems = () => ((state.plan && state.plan.items) || []).slice();
  /* أقرب مهام المعهد (هذا الشهر وما بعده) */
  const upcomingPlan = (n = 3) => planItems().filter((x) => x.month !== "all" && x.month >= thisMonth()).sort((a, b) => a.month.localeCompare(b.month)).slice(0, n);
  const planChip = (x) => { const [i, k] = PLAN_KIND[x.kind] || ["•", ""]; return `<span class="plan-kind k-${esc(x.kind || "")}">${i} ${k}</span>`; };
  function viewPlan() {
    const pl = state.plan || DEFAULT_PLAN;
    const items = planItems();
    const months = [...new Set(items.filter((x) => x.month !== "all").map((x) => x.month))].sort();
    const now = thisMonth();
    const all = items.filter((x) => x.month === "all");
    return `
    ${pageHead(pl.title || "المخطط السنوي للمعهد", "مهام المعهد في المخطط السنوي لجمعية عون وسند الخيرية.", [["الرئيسية", "#/"], ["المخطط السنوي"]])}
    <section class="wrap section">
      ${pl.theme ? `<div class="plan-theme"><small>محور هذا العام</small><b>${esc(pl.theme)}</b><small>معهد المحجة البيضاء</small></div>` : ""}
      <div class="plan-grid">${months.map((m) => `
        <div class="plan-month ${m === now ? "now" : m < now ? "past" : ""}">
          <h3>${esc(monthName(m))}${m === now ? ` <span class="tag">هذا الشهر</span>` : ""}</h3>
          ${items.filter((x) => x.month === m).map((x) => `<div class="plan-item">${planChip(x)}<b>${esc(x.title)}</b>${x.note ? `<small>${esc(x.note)}</small>` : ""}<small class="muted">${esc(x.committee || "")}</small></div>`).join("")}
        </div>`).join("")}
      </div>
      ${all.length ? `<div class="plan-all"><h3>طوال العام</h3>${all.map((x) => `<div class="plan-item">${planChip(x)}<b>${esc(x.title)}</b><small class="muted">${esc(x.committee || "")}</small></div>`).join("")}</div>` : ""}
      <p class="note mt">ⓘ المواعيد تقريبية، وتتبع رمضان والأعياد. تُعلَن التفاصيل في إعلانات المعهد.</p>
    </section>`;
  }

  const viewNotFound = () => `<section class="wrap section"><div class="empty"><h2>الصفحة غير موجودة</h2><a class="btn" href="#/">العودة إلى الرئيسية</a></div></section>`;

  /* ---------------- الموجّه ---------------- */
  /* ================= المرحلة الأولى: تسهيلات للطلاب =================
     كلها محفوظة في هاتف المستخدم فقط (localStorage)، ولا تمس قاعدة البيانات. */
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* */ } };

  /* ---- مشاركة عبر واتساب ونسخ الرابط ---- */
  const shareButtons = () => "";
  const shareBox = () => "";
  const WA_IC = `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3a.4.4 0 0 0 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z"/></svg>`;

  /* ---- «تابع من حيث توقفت» لكل زائر (آخر حلقة أو مادة فتحها) ---- */
  function rememberLast(o) { lsSet("mahajja-last-seen", JSON.stringify(Object.assign({ t: Date.now() }, o))); lsSet("mahajja-last-x", ""); }
  function lastSeenCard() {
    let o = null; try { o = JSON.parse(lsGet("mahajja-last-seen") || "null"); } catch (e) { o = null; }
    if (!o || !o.href || lsGet("mahajja-last-x") === "1") return "";
    return `<section class="wrap continue-top" data-box>
      <div class="continue last-seen">
        <a class="continue-icon" href="${esc(o.href)}" aria-hidden="true" tabindex="-1">▶</a>
        <a class="continue-text" href="${esc(o.href)}">
          <small>تابع من حيث توقفت</small>
          <b>${esc(o.title)}</b>
          <small>${esc(o.sub || "")}</small>
        </a>
        <button type="button" class="ls-x" data-dismiss="last" aria-label="إخفاء">✕</button>
      </div>
    </section>`;
  }

  /* ---- المشغّل الصوتي: السرعة، والرجوع والتقديم ١٠ ثوانٍ، والإكمال من حيث توقف ---- */
  const SPEEDS = [1, 1.25, 1.5, 0.75];
  const speedTxt = (r) => arNum(r).replace(".", "٫") + "×";
  const curSpeed = () => { const v = parseFloat(lsGet("mahajja-speed")); return SPEEDS.includes(v) ? v : 1; };
  const posKey = (a) => "mahajja-pos:" + (a.currentSrc || a.getAttribute("src") || "");
  const mmss = (t) => { t = Math.floor(t); return arNum(Math.floor(t / 60)) + ":" + arNum(t % 60).padStart(2, "٠"); };
  function enhanceAudio(root) {
    (root || document).querySelectorAll("audio:not([data-enh])").forEach((a) => {
      a.dataset.enh = "1";
      a.defaultPlaybackRate = a.playbackRate = curSpeed();
      const saved = parseFloat(lsGet(posKey(a))) || 0;
      a.insertAdjacentHTML("afterend", `<div class="aud-ctl" role="group" aria-label="التحكم في التشغيل">
        <button type="button" class="aud-b" data-aud="back" aria-label="رجوع ١٠ ثوانٍ">↺ ١٠ث</button>
        <button type="button" class="aud-b" data-aud="fwd" aria-label="تقديم ١٠ ثوانٍ">١٠ث ↻</button>
        <button type="button" class="aud-b aud-speed" dir="ltr" data-aud="speed" aria-label="سرعة التشغيل">${speedTxt(curSpeed())}</button>
        ${saved > 15 ? `<button type="button" class="aud-b aud-resume" data-aud="resume">⏵ أكمل من ${mmss(saved)}</button>` : ""}
      </div>`);
      let last = 0;
      a.addEventListener("timeupdate", () => {
        if (Date.now() - last < 4000) return; last = Date.now();
        if (a.currentTime > 15 && (!a.duration || a.currentTime < a.duration - 20)) lsSet(posKey(a), String(Math.floor(a.currentTime)));
      });
      a.addEventListener("ended", () => lsSet(posKey(a), ""));
      a.addEventListener("play", () => { a.playbackRate = curSpeed(); });
    });
  }
  function audAction(btn, act) {
    const box = btn.closest(".aud-ctl"), a = box && box.previousElementSibling;
    if (!a || a.tagName !== "AUDIO") return;
    if (act === "back") a.currentTime = Math.max(0, a.currentTime - 10);
    else if (act === "fwd") a.currentTime = Math.min(a.duration || a.currentTime + 10, a.currentTime + 10);
    else if (act === "speed") {
      const nx = SPEEDS[(SPEEDS.indexOf(curSpeed()) + 1) % SPEEDS.length];
      lsSet("mahajja-speed", String(nx));
      $$("audio").forEach((x) => { x.defaultPlaybackRate = x.playbackRate = nx; });
      $$(".aud-speed").forEach((b) => { b.textContent = speedTxt(nx); });
    } else if (act === "resume") {
      const t = parseFloat(lsGet(posKey(a))) || 0;
      const go = () => { a.currentTime = t; a.play().catch(() => {}); };
      if (a.readyState >= 1) go(); else { a.addEventListener("loadedmetadata", go, { once: true }); a.load(); }
      btn.remove();
    }
  }

  /* ---- تثبيت المنصة على الهاتف ---- */
  let installEvt = null;
  const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  /* إرشاد التثبيت بحسب المتصفح (زر «تثبيت» المباشر لا يتيحه إلا Chrome وEdge وSamsung على أندرويد والحاسوب) */
  function installHint() {
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|; wv\)|Snapchat|TikTok/i.test(ua);
    if (installEvt) return "تفتح كتطبيق بضغطة واحدة، وأسرع، وتعمل صفحاتها حتى عند ضعف الإنترنت.";
    if (inApp) return "افتح هذه الصفحة في المتصفح أولًا: اضغط <b>⋮</b> أو <b>⋯</b> في الأعلى ثم «فتح في المتصفح» (Chrome أو Safari)، ثم ثبّتها من هناك.";
    if (ios && !/safari/i.test(ua) || ios && /crios|fxios|edgios/i.test(ua)) return "على الآيفون يكون التثبيت من Safari: افتح الموقع في Safari، ثم اضغط زر المشاركة <b>⬆︎</b> ثم «إضافة إلى الشاشة الرئيسية».";
    if (ios) return "اضغط زر المشاركة <b>⬆︎</b> في أسفل الشاشة، ثم اختر «إضافة إلى الشاشة الرئيسية».";
    if (/android/i.test(ua)) return "اضغط زر القائمة <b>⋮</b> في أعلى المتصفح، ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».";
    return "من قائمة المتصفح اختر «تثبيت» أو «إضافة إلى الشاشة الرئيسية».";
  }
  const isIOSdev = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const SHARE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M8 10H6.5A1.5 1.5 0 0 0 5 11.5v8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5v-8a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>`;
  const ADD_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>`;
  function openIOSGuide() {
    closeIOSGuide();
    const safari = !/crios|fxios|edgios|FBAN|FBAV|Instagram|WhatsApp/i.test(navigator.userAgent);
    document.body.insertAdjacentHTML("beforeend", `<div class="ios-guide" id="iosGuide" role="dialog" aria-modal="true" aria-label="تثبيت المنصة على الآيفون">
      <div class="ios-sheet">
        <button type="button" class="ls-x ios-x" data-ios-close aria-label="إغلاق">✕</button>
        <img src="assets/icons/icon-192.png" alt="" width="56" height="56">
        <h3>تثبيت المنصة على الآيفون</h3>
        ${safari ? "" : `<p class="ios-warn">⚠️ التثبيت على الآيفون من متصفح <b>Safari</b> فقط. انسخ الرابط وافتحه في Safari أولًا.
          <button type="button" class="btn sm" data-copy-link data-url="${esc(location.href.split("#")[0])}">نسخ رابط المنصة</button></p>`}
        <ol class="ios-steps">
          <li><span class="ios-ic">${SHARE_SVG}</span><span>اضغط زر <b>المشاركة</b> في شريط Safari <b>أسفل الشاشة</b> (مربع يخرج منه سهم).<small>إن لم تجده: اضغط <b>⋯</b> أو <b>ᴀA</b> بجانب عنوان الموقع، ثم «مشاركة».</small></span></li>
          <li><span class="ios-ic">${ADD_SVG}</span><span>انزل في القائمة واختر <b>«إضافة إلى الشاشة الرئيسية»</b>.<small>Add to Home Screen</small></span></li>
          <li><span class="ios-ic ios-ok">✓</span><span>اضغط <b>«إضافة»</b> في الأعلى، فتظهر أيقونة المحجة البيضاء بين تطبيقاتك.</span></li>
        </ol>
        <button type="button" class="btn block" data-ios-close>فهمت</button>
      </div>
      ${safari ? `<div class="ios-point" aria-hidden="true"><span>زر المشاركة هنا</span><b>↓</b></div>` : ""}
    </div>`);
  }
  function closeIOSGuide() { const g = $("#iosGuide"); if (g) g.remove(); }
  function fillInstall() {
    const slot = $("#installSlot");
    if (!slot) return;
    if (isStandalone() || lsGet("mahajja-install-x") === "1") { slot.innerHTML = ""; return; }
    slot.innerHTML = `<div class="install-card" data-box>
      <img src="assets/icons/icon-192.png" alt="" width="48" height="48">
      <div><b>ثبّت المنصة على هاتفك</b>
        <small>${installHint()}</small></div>
      ${installEvt ? `<button type="button" class="btn sm" data-install>تثبيت</button>` : isIOSdev() ? `<button type="button" class="btn sm" data-ios-guide>كيف؟</button>` : ""}
      <button type="button" class="ls-x" data-dismiss="install" aria-label="إخفاء">✕</button>
    </div>`;
  }
  async function doInstall() {
    if (!installEvt) return;
    installEvt.prompt();
    try { await installEvt.userChoice; } catch (e) { /* */ }
    installEvt = null; fillInstall();
  }

  /* ================= المرحلة الثانية =================
     الإعدادات والمفضّلة محفوظة في هذا الجهاز فقط (localStorage). */

  /* ---- المفضّلة ---- */
  const FAV_IC = { lesson: "▶", audio: "♪", video: "▶", book: "📕", file: "📄", text: "☰", series: "📚", playlist: "☰", course: "🎓" };
  const FAV_GROUP = { lesson: "الحلقات والدروس", audio: "الحلقات والدروس", video: "الحلقات والدروس", text: "الحلقات والدروس", book: "الكتب", file: "الكتب", series: "السلاسل وقوائم التشغيل", playlist: "السلاسل وقوائم التشغيل", course: "الدورات" };
  const favs = () => { try { const x = JSON.parse(lsGet("mahajja-favs") || "[]"); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  const saveFavs = (xs) => lsSet("mahajja-favs", JSON.stringify(xs));
  const isFav = (k) => favs().some((x) => x.k === k);
  const favBtn = (o) => `<button type="button" class="ph-share ph-fav${isFav(o.k) ? " on" : ""}" data-fav="${esc(JSON.stringify(o))}" aria-pressed="${isFav(o.k)}">${isFav(o.k) ? "★ في المفضّلة" : "☆ أضف إلى المفضّلة"}</button>`;
  function toggleFav(btn) {
    let o; try { o = JSON.parse(btn.dataset.fav); } catch (e) { return; }
    const xs = favs(), i = xs.findIndex((x) => x.k === o.k);
    if (i >= 0) { xs.splice(i, 1); toast("أُزيل من المفضّلة"); } else { xs.unshift(Object.assign({ t: Date.now() }, o)); toast("أُضيف إلى المفضّلة ★"); }
    saveFavs(xs);
    const on = i < 0;
    btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on));
    btn.textContent = on ? "★ في المفضّلة" : "☆ أضف إلى المفضّلة";
  }
  const removeFav = (k) => saveFavs(favs().filter((x) => x.k !== k));
  function viewFavorites() {
    const xs = favs();
    const groups = [...new Set(xs.map((x) => FAV_GROUP[x.kind] || "أخرى"))];
    return `
    ${pageHead("المفضّلة", "ما حفظته للرجوع إليه. تُحفظ المفضّلة في هذا الجهاز.", [["الرئيسية", "#/"], ["المفضّلة"]])}
    <section class="wrap section narrow">
      ${xs.length ? groups.map((g) => `<h2 class="sub-title">${esc(g)}</h2>
        <ul class="found fav-list mb">${xs.filter((x) => (FAV_GROUP[x.kind] || "أخرى") === g).map((x) => `<li>
          <a href="${esc(x.href)}"><span class="num-pill">${FAV_IC[x.kind] || "★"}</span><span><b>${esc(x.title)}</b><small class="muted">${esc(x.sub || "")}</small></span></a>
          <button type="button" class="fav-rm" data-fav-rm="${esc(x.k)}" aria-label="إزالة من المفضّلة">✕</button></li>`).join("")}</ul>`).join("")
        : `<div class="empty"><p style="font-size:2.2rem;margin:0">☆</p><p><b>لم تحفظ شيئًا بعد.</b></p><p>اضغط «☆ أضف إلى المفضّلة» أعلى أي حلقة أو كتاب أو سلسلة أو دورة، فتجده هنا.</p>
          <div class="actions center"><a class="btn" href="#/space">تصفّح فضاء الطلاب</a><a class="btn ghost" href="#/library">المكتبة العلمية</a></div></div>`}
    </section>`;
  }

  /* ---- البحث الشامل: الدورات والكتب والسلاسل والحلقات ---- */
  function viewSearch(params) {
    const q = ((params && params.get("q")) || "").trim();
    const k = norm(q);
    const hit = (...xs) => k && xs.some((x) => norm(x).includes(k));
    const vis = (cat) => topics().some((t) => t.id === cat);
    const progs = k ? programs().filter((c) => !c.hidden && hit(c.title, c.desc, (c.goals || []).join(" "))) : [];
    const books = k ? libDocs().filter((i) => hit(i.title, i.author, i.desc)) : [];
    const ser = k ? state.series.filter((s) => vis(s.cat) && hit(s.name, s.matn, s.author, s.desc)) : [];
    const pls = k ? state.courses.filter((c) => { const s = seriesOf(c.series); return s && vis(s.cat) && hit(c.title, c.desc); }) : [];
    const eps = [];
    if (k) state.courses.forEach((c) => { const s = seriesOf(c.series); if (!s || !vis(s.cat)) return; c.lessons.forEach((l) => { if (hit(l.topic, l.title, l.summary)) eps.push({ c, l, s }); }); });
    const singles = k ? state.library.filter((i) => isAV(i) && vis(i.cat) && hit(i.title, i.author, i.desc)) : [];
    const n = progs.length + books.length + ser.length + pls.length + eps.length + singles.length;
    const row = (href, pill, title, sub) => `<li><a href="${href}"><span class="num-pill">${pill}</span><span><b>${esc(title)}</b><small class="muted">${esc(sub || "")}</small></span></a></li>`;
    const grp = (title, items) => items.length ? `<h2 class="sub-title">${title} <small class="muted">(${arNum(items.length)})</small></h2><ul class="found mb">${items.join("")}</ul>` : "";
    return `
    ${pageHead("البحث في المنصة", "ابحث في الدورات والكتب والسلاسل والحلقات معًا.", [["الرئيسية", "#/"], ["البحث"]])}
    <section class="wrap section narrow">
      <form class="search mb" data-form="globalSearch" role="search">
        <input type="search" name="q" value="${esc(q)}" placeholder="اكتب كلمة: اسم متن، موضوع، شيخ، كتاب…" aria-label="البحث في المنصة" ${q ? "" : "autofocus"}>
        <button class="btn">بحث</button>
      </form>
      ${!k ? `<p class="muted">لا يهم الهمز ولا التاء المربوطة ولا الألف المقصورة: «الاخضري» تجد «الأخضري».</p>`
        : n ? `<p class="muted">${arNum(n)} نتيجة لـ«${esc(q)}»</p>
          ${grp("الدورات", progs.map((c) => row("#/courses/" + c.id, "🎓", c.title, c.desc)))}
          ${grp("الكتب", books.map((i) => row("#/library/item/" + i.id, "📕", i.title, i.author)))}
          ${grp("المتون والسلاسل", ser.map((s) => row("#/series/" + s.id, "📚", s.name, catOf(s.cat).name)))}
          ${grp("قوائم التشغيل", pls.map((c) => row("#/playlist/" + c.id, ic("play"), c.title, seriesOf(c.series).name)))}
          ${grp("الحلقات", eps.slice(0, 40).map(({ c, l, s }) => row(`#/lesson/${c.id}/${l.id}`, pad2(l.num), l.topic || l.title, `${s.name} — ${c.title}`)))}
          ${grp("دروس وتلاوات مفردة", singles.map((i) => row("#/space/item/" + i.id, typeIcon[i.type] || "♪", i.title, i.author)))}`
        : `<div class="empty">لا توجد نتائج لـ«${esc(q)}». جرّب كلمة أقصر أو أخرى.</div>`}
    </section>`;
  }

  /* ---- الإعدادات ---- */
  const FONT_STEPS = [85, 90, 100, 110, 120, 130, 140, 150];
  const curFontPct = () => { const v = Number(lsGet("mahajja-fontpct")); if (FONT_STEPS.includes(v)) return v; const o = lsGet("mahajja-font"); return o === "lg" ? 110 : o === "xl" ? 125 : 100; };
  function stepFont(dir) {
    const cur = curFontPct();
    let i = FONT_STEPS.findIndex((x) => x >= cur); if (i < 0) i = FONT_STEPS.length - 1;
    if (FONT_STEPS[i] !== cur && dir < 0) i++;
    const nx = FONT_STEPS[Math.max(0, Math.min(FONT_STEPS.length - 1, i + dir))];
    lsSet("mahajja-fontpct", String(nx)); lsSet("mahajja-font", "");
    document.documentElement.style.fontSize = nx === 100 ? "" : nx + "%";
    delete document.documentElement.dataset.font;
  }
  const curTheme = () => lsGet("mahajja-theme") || "light"; // الافتراضي: نهاري (خلفية فاتحة)
  function setTheme(v) {
    if (v === "auto") { delete document.documentElement.dataset.theme; lsSet("mahajja-theme", "auto"); }
    else { document.documentElement.dataset.theme = v; lsSet("mahajja-theme", v); }
  }
  function setReadFont(v) {
    if (v) document.documentElement.dataset.read = v; else delete document.documentElement.dataset.read;
    lsSet("mahajja-readfont", v || "");
  }
  const seg = (attr, cur, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button type="button" class="${String(cur) === String(v) ? "on" : ""}" data-${attr}="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join("")}</div>`;
  function viewSettings() {
    const pct = curFontPct();
    const build = (() => { const m = document.querySelector('meta[name="build"]'); return m && m.content !== "__BUILD__" ? m.content : "محلي"; })();
    return `
    ${pageHead("الإعدادات", "تُحفظ إعداداتك في هذا الجهاز.", [["الرئيسية", "#/"], ["الإعدادات"]])}
    <section class="wrap section narrow settings">
      <h2 class="sub-title">المظهر</h2>
      <div class="set-group">
        <div class="set-row"><span>الوضع</span>${seg("set-theme", curTheme(), [["auto", "تلقائي"], ["light", "نهاري"], ["dark", "ليلي"]])}</div>
      </div>

      <h2 class="sub-title">الخط</h2>
      <div class="set-group">
        <div class="set-row"><span>حجم الخط</span>
          <div class="stepper-ctl"><button type="button" data-font-step="-1" aria-label="تصغير الخط" ${pct <= FONT_STEPS[0] ? "disabled" : ""}>−</button><b dir="ltr">${arNum(pct)}٪</b><button type="button" data-font-step="1" aria-label="تكبير الخط" ${pct >= FONT_STEPS[FONT_STEPS.length - 1] ? "disabled" : ""}>+</button></div></div>
        <div class="set-row"><span>خط القراءة<small>للملخصات والفوائد والمقالات</small></span>${seg("set-read", lsGet("mahajja-readfont") || "", [["", "حديث"], ["naskh", "نسخي"]])}</div>
        <p class="set-preview">${esc(SITE.hadith)}</p>
      </div>

      <h2 class="sub-title">الصوت</h2>
      <div class="set-group">
        <div class="set-row"><span>سرعة التشغيل</span>${seg("set-speed", curSpeed(), SPEEDS.slice().sort((a, b) => a - b).map((r) => [r, speedTxt(r)]))}</div>
      </div>

      <h2 class="sub-title">شارك المنصة</h2>
      <div class="set-group set-share">
        <div class="share-row"><button type="button" class="btn block wa-share" data-share-site>${WA_IC} مشاركة عبر واتساب</button>
        <button type="button" class="btn block ghost" data-copy-link data-url="${esc(location.href.split("#")[0])}">نسخ رابط المنصة</button></div>
      </div>

      <h2 class="sub-title">بياناتك على هذا الجهاز</h2>
      <div class="set-group">
        <button type="button" class="set-row set-link" data-clear-history><span>🗑 مسح سجل الاستماع و«تابع من حيث توقفت»</span></button>
      </div>
      <p class="muted small center-text" data-ver-tap>الإصدار <bdi dir="ltr">${esc(build)}</bdi></p>
    </section>`;
  }

  /* ---- الاختبار: سؤال في كل شاشة، مع شريط تقدّم وحفظ تلقائي للإجابات ---- */
  const qsDraftKey = (f) => "mahajja-quiz:" + f.dataset.course + "@" + (f.dataset.unit || "");
  function enhanceQuiz() {
    const f = $("#quizForm");
    if (!f || f.classList.contains("stepper")) return;
    const fs = $$("fieldset", f);
    if (fs.length < 2) return;
    f.classList.add("stepper");
    $$("input[required]", f).forEach((x) => x.removeAttribute("required"));
    let draft = {}; try { draft = JSON.parse(lsGet(qsDraftKey(f)) || "{}") || {}; } catch (e) { draft = {}; }
    Object.entries(draft).forEach(([n, val]) => { const el = f.querySelector(`input[name="${n}"][value="${val}"]`); if (el) el.checked = true; });
    fs[0].insertAdjacentHTML("beforebegin", `<div class="qs-head"><b id="qsNum"></b><span class="bar"><span id="qsBar"></span></span></div>`);
    fs[fs.length - 1].insertAdjacentHTML("afterend", `<div class="qs-nav">
        <button type="button" class="btn ghost" data-qs="prev">→ السابق</button>
        <button type="button" class="btn" data-qs="next">التالي ←</button></div>
      <div class="qs-dots" aria-label="الانتقال إلى سؤال">${fs.map((x, i) => `<button type="button" data-qs-go="${i}" aria-label="السؤال ${arNum(i + 1)}">${arNum(i + 1)}</button>`).join("")}</div>`);
    const answered = new Set($$("input:checked", f).map((x) => x.name)).size;
    if ($("#quizProgress")) $("#quizProgress").textContent = `أجبت عن ${arNum(answered)} من ${arNum(fs.length)}`;
    const first = fs.findIndex((x) => !x.querySelector("input:checked"));
    qsShow(first < 0 ? fs.length - 1 : first);
  }
  function qsShow(i) {
    const f = $("#quizForm"); if (!f) return;
    const fs = $$("fieldset", f), n = fs.length;
    i = Math.max(0, Math.min(n - 1, i));
    f.dataset.step = i;
    fs.forEach((x, j) => { x.hidden = j !== i; });
    $("#qsNum").textContent = `السؤال ${arNum(i + 1)} من ${arNum(n)}`;
    $("#qsBar").style.width = Math.round(((i + 1) / n) * 100) + "%";
    f.querySelector('[data-qs="prev"]').disabled = i === 0;
    const last = i === n - 1;
    f.querySelector('[data-qs="next"]').hidden = last;
    const sub = f.querySelector("button.btn.lg"); if (sub) sub.hidden = !last;
    $$(".qs-dots button", f).forEach((b, j) => { b.classList.toggle("cur", j === i); b.classList.toggle("done", !!fs[j].querySelector("input:checked")); });
  }
  function qsGo(dir, manual) {
    const f = $("#quizForm"); if (!f) return;
    const i = Number(f.dataset.step || 0);
    if (manual && dir > 0 && !$$("fieldset", f)[i].querySelector("input:checked")) { toast("اختر إجابة، أو انتقل برقم السؤال أسفل الصفحة", "warn"); }
    qsShow(i + dir);
    f.scrollIntoView({ block: "start" });
  }
  let qsTimer = 0;
  function qsChanged(f, input) {
    const d = {}; $$("input:checked", f).forEach((x) => { d[x.name] = x.value; });
    lsSet(qsDraftKey(f), JSON.stringify(d));
    const fs = $$("fieldset", f), i = Number(f.dataset.step || 0);
    $$(".qs-dots button", f).forEach((b, j) => b.classList.toggle("done", !!fs[j].querySelector("input:checked")));
    clearTimeout(qsTimer);
    if (input.closest("fieldset") === fs[i] && i < fs.length - 1) qsTimer = setTimeout(() => qsShow(i + 1), 450);
  }

  /* ---- فائدة اليوم: تختارها الإدارة، وتتبدّل يوميًا ---- */
  function fawaidCard() {
    const xs = (((state.settings || {}).home || {}).fawaid || []).filter((x) => x && x.text);
    if (!xs.length) return "";
    const d = new Date(); const day = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5);
    const f = xs[day % xs.length];
    return `<section class="wrap section fawaid-sec"><div class="fawaid">
      <span class="fawaid-tag">💡 فائدة اليوم</span>
      <p>${esc(f.text)}</p>${f.src ? `<small>— ${esc(f.src)}</small>` : ""}
    </div></section>`;
  }

  /* عدّاد الزيارات: صفحة واحدة مرة في الجلسة، ولا يُحسب أعضاء الإدارة ولا النسخة المحلية */
  function trackView(area, seg) {
    if (!MH.cloud.logView || currentStaff() || /^(localhost|127\.)/.test(location.hostname)) return;
    /* لا تُحسب برامج الفهرسة والمعاينة الآلية (محركات البحث وأدوات الفحص) */
    if (navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|telegram/i.test(navigator.userAgent)) return;
    const path = (area === "lesson" || area === "student") ? seg.slice(0, 3).join("/") : seg.slice(0, 2).join("/") || "home";
    const key = "mahajja-seen:" + path;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, "1"); } catch (e) { /* */ }
    MH.cloud.logView(path || "home");
  }

  function route() {
    const raw = location.hash.slice(1) || "/";
    const [path, qs] = raw.split("?");
    const params = new URLSearchParams(qs || "");
    const seg = path.split("/").filter(Boolean);
    let html = "";
    let area = seg[0] || "home";

    /* تحويل الروابط القديمة إلى أماكنها الجديدة (روابط مُشاركة سابقًا) */
    const redirect = (h) => { location.replace(h); return true; };
    if (area === "library" && seg[1] === "item") { const it = state.library.find((i) => i.id === seg[2]); if (isAV(it) && redirect("#/space/item/" + it.id)) return; }
    if (area === "library" && !seg[1] && params.get("cat") && params.get("cat") !== "general" && topicsAll().some((t) => t.id === params.get("cat")) && !libDocs().some((i) => i.cat === params.get("cat")) && redirect("#/space/" + params.get("cat"))) return;
    if (area === "student" && seg[1] === "courses" && redirect("#/courses")) return;
    if (area === "account" && redirect("#/student")) return;
    if (area === "space" && seg[1] === "adhkar" && !params.get("sub") && !topicCount("adhkar") && redirect("#/adhkar")) return;

    /* واجهة الدخول أولًا: من لم يدخل حسابه يرى الدخول/إنشاء الحساب قبل التطبيق
       (تبقى مفتوحة: ادعم المعهد، والتحقق من الشهادات، ولأعضاء الإدارة) */
    const gated = !me() && !currentStaff() && !staffDevice() && lsGet("mahajja-guest") !== "1" && !["support", "verify"].includes(area) && !(area === "student" && !seg[1]);
    document.body.classList.toggle("gated", gated);
    if (gated) { gateNext = location.hash && location.hash !== "#/" ? location.hash : ""; html = viewGate(); }
    else if (area === "home") html = viewHome();
    else if (area === "library") html = seg[1] === "item" ? viewLibraryItem(seg[2]) : viewLibrary(params);
    else if (area === "space") html = !seg[1] ? viewSpace(params) : seg[1] === "item" ? viewLibraryItem(seg[2]) : viewTopic(seg[1], params);
    else if (area === "verify") html = viewVerify(params);
    else if (area === "plan") html = viewNotFound(); // المخطط السنوي قيد النقاش: يُعرض في لوحة الإدارة فقط
    else if (area === "noor") html = viewNoor();
    else if (["mushaf", "adhkar", "tasbih", "quiz"].includes(area)) html = window.MHX ? MHX.view(area, seg, params, mxHelpers()) : viewNotFound();
    else if (area === "courses") html = seg[1] ? viewCourseInfo(seg[1]) : viewStudentCourses();
    else if (area === "about") html = viewAbout();
    else if (area === "settings") html = viewSettings();
    else if (area === "support") html = viewSupport();
    else if (area === "favorites") html = viewFavorites();
    else if (area === "search") html = viewSearch(params);
    else if (area === "series") html = viewSeries(seg[1]);
    else if (area === "playlist") html = viewPlaylist(seg[1]);
    else if (area === "lesson") html = viewLessonPublic(seg[1], seg[2]);
    else if (area === "student") {
      if (!me()) html = viewAuth();
      else if (!seg[1]) html = viewStudentDash();
      else if (seg[1] === "course") html = viewCourse(seg[2]);
      else if (seg[1] === "lesson") html = viewLesson(seg[2], seg[3]);
      else if (seg[1] === "quiz") html = viewQuiz(seg[2], params);
      else if (seg[1] === "stage") html = viewQuiz(seg[2], params, seg[3]);
      else if (seg[1] === "certificates") html = viewCertificates();
      else if (seg[1] === "certificate") html = viewCertificate(seg[2]);
      else if (seg[1] === "account") html = viewAccount();
      else html = viewNotFound();
    } else html = viewNotFound();

    if (html === "") return; // تمّت إعادة التوجيه
    $("#app").innerHTML = html;
    document.body.dataset.area = area;
    /* القائمة الثلاثية: الرئيسية (ومعها المكتبة وفضاء الطلاب) · الدورات المتاحة · حسابي */
    const navArea = area === "courses" ? "courses" : area === "student" ? "student" : area === "favorites" ? "favorites" : ["about", "settings", "search", "support"].includes(area) ? "" : "home";
    $$(".main-nav a").forEach((a) => a.classList.toggle("on", a.dataset.area === navArea));
    $$(".bottom-nav a").forEach((a) => a.classList.toggle("on", a.dataset.tab2 === navArea));
    $("#navToggle").setAttribute("aria-expanded", "false");
    document.body.classList.remove("nav-open");
    updateUserChip();
    updateAdminLink();
    closeAuthModal();
    renderRegBar(area);
    renderStorageWarn();
    trackView(area, seg);
    enhanceAudio($("#app"));
    markQuran($("#app"));
    if (window.MHX && ["mushaf", "adhkar", "tasbih", "quiz"].includes(area)) MHX.mount(area, seg, params, mxHelpers());
    if (window.MHX && MHX.tilawat && $("#tlwBox")) MHX.tilawat($("#tlwBox"));
    enhanceQuiz();
    fillInstall();
    window.scrollTo(0, 0);
    /* سجلّ تنقّل داخل التطبيق لزر «رجوع» */
    const cur = location.hash || "#/";
    if (navStack.length > 1 && navStack[navStack.length - 2] === cur) navStack.pop();
    else if (navStack[navStack.length - 1] !== cur) navStack.push(cur);
  }
  const navStack = [];
  const mxHelpers = () => ({ pageHead, ic, markQuran });
  /* الآيات القرآنية بين القوسين ﴿ ﴾ تُعرض بالخط العثماني */
  function markQuran(root) {
    if (!root || !root.textContent.includes("﴿")) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.includes("﴿") && !n.parentElement.closest("script, style, textarea, input, .quran") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach((n) => {
      const parts = n.nodeValue.split(/(﴿[^﴾]*﴾)/g); if (parts.length < 2) return;
      const f = document.createDocumentFragment();
      parts.forEach((t) => { if (!t) return; if (/^﴿[^﴾]*﴾$/.test(t)) { const sp = document.createElement("span"); sp.className = "quran"; sp.textContent = t; f.appendChild(sp); } else f.appendChild(document.createTextNode(t)); });
      n.parentNode.replaceChild(f, n);
    });
  }

  function closeUserMenu() {
    const m = $("#userMenu"), b = $("#userMenuBtn");
    if (m) m.hidden = true;
    if (b) b.setAttribute("aria-expanded", "false");
  }

  /* رابط «لوحة الإدارة» في الموقع العام: خاص، يظهر فقط لمن له جلسة إدارية صالحة على هذا الجهاز.
     لا يمنح أي صلاحية؛ لوحة الإدارة نفسها تتحقق من الحساب ودوره عند كل صفحة وعملية. */
  function updateAdminLink() {
    const acc = currentStaff();
    document.querySelectorAll(".nav-admin, #adminChip, #adminFab").forEach((x) => x.parentNode.removeChild(x));
    delete document.body.dataset.staff;
    if (!acc) return;
    const role = ROLES[acc.role];
    $(".main-nav").insertAdjacentHTML("beforeend",
      `<a href="admin/#/overview" class="nav-admin" data-area="admin">🛡️ لوحة الإدارة <span class="tag role-tag role-${acc.role}">${role.label}</span></a>`);
    document.body.dataset.staff = acc.role; // نقطة بلون الدور على زر القائمة في الهاتف
    /* زر عائم للعودة إلى لوحة الإدارة من أي صفحة (لأصحاب الجلسة الإدارية فقط) */
    document.body.insertAdjacentHTML("beforeend", `<a id="adminFab" class="admin-fab" href="admin/#/overview" title="العودة إلى لوحة الإدارة">🛡️ الإدارة</a>`);
  }

  function updateUserChip() {
    const u = me();
    $("#userChip").innerHTML = u
      ? `<div class="user-menu-wrap">
          <button type="button" class="avatar" id="userMenuBtn" aria-haspopup="true" aria-expanded="false" aria-controls="userMenu" title="حسابي: ${esc(u.name)}">${esc(u.name.trim()[0])}</button>
          <div class="user-menu" id="userMenu" role="menu" hidden>
            <div class="um-head"><b>${esc(u.name)} <span class="tag role-tag role-student">طالب</span></b><small dir="ltr">${esc(contactOf(u))}</small></div>
            <a href="#/student" role="menuitem">لوحتي</a>
            <a href="#/courses" role="menuitem">الدورات المتاحة</a>
            <a href="#/student/certificates" role="menuitem">شهاداتي</a>
            <a href="#/student/account" role="menuitem">حسابي</a>
            <button type="button" class="um-logout" role="menuitem" data-logout>تسجيل الخروج ⎋</button>
            ${isLast(u) ? `<button type="button" class="um-forget" role="menuitem" data-logout-forget>الخروج ونسيان هذا الجهاز</button>` : ""}
          </div>
        </div>`
      : `<a href="#/student" class="btn sm">دخول الطلاب</a>`;
  }

  /* ---------------- الأحداث ---------------- */
  /* الانتقال إلى عنوان؛ وإن كان هو العنوان الحالي تُعاد الصفحة يدويًا (فالمتصفح لا يطلق hashchange) */
  const go = (h) => { if (location.hash === h) route(); else location.hash = h; };

  function login(u, remember) {
    state.session = u.id;
    /* اطلب من المتصفح ألا يحذف بيانات الموقع تلقائيًا، فيبقى الطالب داخلًا على جهازه */
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* */ }
    if (remember) setLast(u); else forgetLast();
    const wasModal = !!$(".modal-back");
    const pending = state.pendingEnroll && program(state.pendingEnroll);
    state.pendingEnroll = null;
    if (pending) {
      save();
      closeAuthModal();
      requestJoin(pending.id);
      return;
    }
    save();
    toast("أهلًا بك، " + u.name);
    if (wasModal) { closeAuthModal(); go("#/courses"); return; }
    if (document.body.classList.contains("gated")) { const n = gateNext; gateNext = ""; go(n || "#/"); return; }
    go("#/student");
  }

  /* طلب الالتحاق بدورة: يتطلب حسابًا، ويُرسل إلى الإدارة للموافقة */
  async function requestJoin(cid) {
    const c = program(cid);
    if (!c) return;
    const r = await MH.cloud.requestEnrollment(cid);
    if (r.error) { toast(MH.cloud.msg(r.error), "warn"); go("#/courses/" + cid); return; }
    save();
    toast(r.data === "approved" ? `أنت ملتحق بدورة «${c.title}»` : `أُرسل طلب التحاقك بدورة «${c.title}»، وستراجعه الإدارة`);
    go(r.data === "approved" ? "#/student/course/" + cid : "#/courses/" + cid);
  }
  function enroll(cid) {
    if (!me()) {
      state.pendingEnroll = cid; save();
      if (onAuthPage()) { route(); return; }
      openAuthModal(cid);
      return;
    }
    requestJoin(cid);
  }


  /* زر «رجوع»: للصفحة السابقة داخل التطبيق، وإلا للصفحة الأم */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-back]");
    if (!b) return;
    e.preventDefault();
    if (navStack.length > 1) history.back(); else location.hash = b.dataset.back || "#/";
  });
  /* مربعات الرئيسية: اللمس في أي مكان من المربع يفتح القسم */
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".home-grid .lib-feature");
    if (!card || e.target.closest("a[href]:not(.lib-go)")) return;
    const go = card.querySelector("a.lib-go");
    if (go) { e.preventDefault(); location.hash = go.getAttribute("href"); }
  });
  /* «الدخول كزائر»: يتصفّح المنصة دون حساب، ويبقى التسجيل متاحًا من شريط «سجّل الآن» */
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-guest]")) return;
    lsSet("mahajja-guest", "1");
    const n = gateNext; gateNext = "";
    if (n && n !== location.hash) location.hash = n; else route();
  });
  let verTaps = 0, verTimer = 0;
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-ver-tap]")) return;
    verTaps++; clearTimeout(verTimer); verTimer = setTimeout(() => { verTaps = 0; }, 2500);
    if (verTaps >= 5) { verTaps = 0; try { window.top.location.href = new URL("admin/#/overview", location.href).href; } catch (e) { location.href = "admin/#/overview"; } }
  });
  document.addEventListener("click", async (e) => {
    if (e.target.classList && e.target.classList.contains("modal-back")) { state.pendingEnroll = null; save(); closeAuthModal(); return; }
    const um = $("#userMenu");
    if (um && !um.hidden && !e.target.closest(".user-menu-wrap")) closeUserMenu();
    if (um && !um.hidden && e.target.closest(".user-menu a")) closeUserMenu();
    const t = e.target.closest("button, a, [data-tab], [data-locked]");
    if (!t) return;
    const d = t.dataset;

    if (d.payApp) { openPayApp(t); return; }

    if (d.copyText !== undefined) {
      const v = d.copyText;
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject())
        .then(() => toast("تم نسخ الرقم"))
        .catch(() => toast(v));
      return;
    }
    if (d.copyLink !== undefined) {
      const url = d.url || location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
        .then(() => toast("تم نسخ الرابط"))
        .catch(() => toast(url));
      return;
    }
    if (d.aud) { audAction(t, d.aud); return; }
    if (d.fav) { toggleFav(t); return; }
    if (d.favRm) { removeFav(d.favRm); route(); return; }
    if (d.setTheme) { setTheme(d.setTheme); route(); return; }
    if (d.setRead !== undefined) { setReadFont(d.setRead); route(); return; }
    if (d.fontStep) { stepFont(Number(d.fontStep)); route(); return; }
    if (d.setSpeed) { lsSet("mahajja-speed", d.setSpeed); $$("audio").forEach((x) => { x.defaultPlaybackRate = x.playbackRate = Number(d.setSpeed); }); route(); return; }
    if (d.clearHistory !== undefined) {
      if (!confirmTap(t, "تأكيد المسح؟")) return;
      try { Object.keys(localStorage).filter((k) => k.startsWith("mahajja-pos:") || k === "mahajja-last-seen").forEach((k) => localStorage.removeItem(k)); } catch (e2) { /* */ }
      toast("مُسح سجل الاستماع من هذا الجهاز"); route(); return;
    }
    if (d.qs) { qsGo(d.qs === "next" ? 1 : -1, true); return; }
    if (d.qsGo !== undefined) { qsShow(Number(d.qsGo)); return; }
    if (d.install !== undefined) { doInstall(); return; }
    if (d.iosGuide !== undefined) { openIOSGuide(); return; }
    if (d.iosClose !== undefined) { closeIOSGuide(); return; }
    if (d.shareSite !== undefined) {
      e.preventDefault();
      window.open("https://wa.me/?text=" + encodeURIComponent(SITE.name + " — «" + SITE.slogan + "»\n" + location.href.split("#")[0]), "_blank", "noopener");
      return;
    }
    if (d.showInstall !== undefined) {
      lsSet("mahajja-install-x", "");
      if (isStandalone()) { e.preventDefault(); toast("المنصة مثبّتة على جهازك بالفعل"); return; }
      if (isIOSdev() && !installEvt) { e.preventDefault(); openIOSGuide(); return; }
      if (installEvt) { e.preventDefault(); doInstall(); return; }
      setTimeout(() => { fillInstall(); const el = $("#installSlot"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }, 60);
      return;
    }
    if (d.dismiss) { e.preventDefault(); lsSet("mahajja-" + d.dismiss + "-x", "1"); const box = t.closest("[data-box]"); if (box) box.remove(); return; }
    if (d.soon !== undefined) {
      e.preventDefault();
      toast("هذا القسم قيد الإعداد، وسيُتاح قريبًا بإذن الله", "warn");
    } else if (d.tab) {
      const scope = t.closest(".auth") || document;
      $$(".tab", scope).forEach((x) => x.classList.toggle("on", x === t));
      $$("[data-pane]", scope).forEach((p) => (p.hidden = p.dataset.pane !== d.tab));
      const first = $("[data-pane]:not([hidden]) input", scope);
      if (first) first.focus();
    } else if (d.enroll) enroll(d.enroll);
    else if (d.signup !== undefined) {
      state.pendingEnroll = null; save();
      if (onAuthPage()) { route(); return; }
      openAuthModal(null);
    } else if (d.closeModal !== undefined) {
      state.pendingEnroll = null; save(); closeAuthModal();
    } else if (d.hideRegbar !== undefined) {
      try { sessionStorage.setItem("mahajja-regbar", "x"); } catch (e2) { /* */ }
      const b = $("#regBar"); if (b) b.remove();
    } else if (d.complete) {
      const [cid, lid] = d.complete.split("|");
      const u = me();
      if (!u.enrolled[cid].includes(lid)) u.enrolled[cid].push(lid);
      save();
      const c = program(cid);
      toast(c.lessons.every((l) => u.enrolled[cid].includes(l.id)) ? "أحسنت! أتممت جميع الدروس، والاختبار متاح الآن" : "أحسنت! تم إتمام الدرس");
      if (d.go) location.hash = d.go; else route();
    } else if (d.locked !== undefined) {
      toast(d.locked === "quiz" ? "يُفتح الامتحان النهائي بعد إتمام الدروس واجتياز الاختبارات المرحلية" : d.locked === "stage" ? "يُفتح اختبار الوحدة بعد إتمام دروسها" : "هذا الدرس مقفل: أتمّ ما قبله أولًا", "warn");
    } else if (d.forgot !== undefined) {
      const h = t.parentElement.querySelector(".forgot-help"); if (h) h.hidden = !h.hidden;
      const w = h && h.querySelector(".forgot-wa"); if (w && !w.innerHTML) w.innerHTML = waBtn("السلام عليكم، نسيتُ كلمة مرور حسابي في منصة المحجة البيضاء، وأرجو مساعدتي.", "اطلب كلمة مرور مؤقتة عبر واتساب");
    } else if (d.pwToggle !== undefined) {
      // يعالجه js/core.js لكل خانات كلمة المرور
    } else if (d.forgetLast !== undefined) {
      forgetLast(); preferLogin = true;
      if ($(".modal-back")) openAuthModal(modalCid); else route();
    } else if (t.id === "userMenuBtn") {
      const m = $("#userMenu"); const open = m.hidden;
      m.hidden = !open; t.setAttribute("aria-expanded", String(open));
      if (open) { const f = m.querySelector("a"); if (f) f.focus(); }
    } else if (t.id === "logout" || d.logout !== undefined || d.logoutForget !== undefined) {
      const forget = d.logoutForget !== undefined;
      if (forget) forgetLast();
      state.pendingEnroll = null;
      await MH.cloud.signOut();
      $("#toasts").innerHTML = ""; // لا تبقى رسالة ترحيب باسم الطالب ظاهرة بعد خروجه
      toast(forget ? "تم تسجيل الخروج ومسح حسابك من هذا الجهاز" : getLast() ? "تم تسجيل الخروج. للعودة: اضغط «دخول» واكتب كلمة مرورك" : "تم تسجيل الخروج. للعودة: اضغط «دخول» برقمك أو بريدك");
      go("#/");
    } else if (t.id === "shareBtn") {
      const url = location.href;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
        .then(() => toast("تم نسخ الرابط"))
        .catch(() => toast(url));
    } else if (t.id === "navToggle") {
      const open = !document.body.classList.contains("nav-open");
      document.body.classList.toggle("nav-open", open);
      t.setAttribute("aria-expanded", String(open));
    } else if (t.id === "fontToggle") {
      const sizes = ["", "lg", "xl"];
      const cur = sizes.indexOf(document.documentElement.dataset.font || "");
      const nx = sizes[(cur + 1) % sizes.length];
      if (nx) document.documentElement.dataset.font = nx; else delete document.documentElement.dataset.font;
      toast(["حجم الخط: عادي", "حجم الخط: كبير", "حجم الخط: كبير جدًا"][(cur + 1) % sizes.length]);
      try { localStorage.setItem("mahajja-font", nx); } catch (e2) { /* */ }
    } else if (t.id === "themeToggle") {
      const cur = document.documentElement.dataset.theme === "dark" ||
        (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.dataset.theme = cur ? "light" : "dark";
      try { localStorage.setItem("mahajja-theme", document.documentElement.dataset.theme); } catch (e2) { /* */ }
    } else if (d.zoom !== undefined) {
      const img = t.querySelector("img");
      const box = document.createElement("div");
      box.className = "lightbox"; box.tabIndex = -1;
      box.innerHTML = `<img src="${img.src}" alt="${esc(img.alt)}"><button type="button" class="lb-close" aria-label="إغلاق">✕</button>`;
      box.addEventListener("click", () => box.remove());
      document.body.appendChild(box); box.focus();
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-locked]")) { e.preventDefault(); e.target.click(); }
  });
  document.addEventListener("change", (e) => {
    const f = e.target.form;
    if (f && f.id === "quizForm") {
      const total = f.querySelectorAll("fieldset").length;
      const answered = new Set($$("input:checked", f).map((x) => x.name)).size;
      $("#quizProgress").textContent = `أجبت عن ${arNum(answered)} من ${arNum(total)}`;
      if (f.classList.contains("stepper")) qsChanged(f, e.target);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const um = $("#userMenu"); if (um && !um.hidden) { closeUserMenu(); $("#userMenuBtn").focus(); return; }
    const lb = $(".lightbox"); if (lb) { lb.remove(); return; }
    if ($(".modal-back")) { state.pendingEnroll = null; save(); closeAuthModal(); }
  });

  document.addEventListener("submit", async (e) => {
    const f = e.target;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f).entries());

    switch (f.dataset.form || f.id) {
      case "globalSearch": {
        location.hash = "#/search" + ((v.q || "").trim() ? "?q=" + encodeURIComponent(v.q.trim()) : "");
        break;
      }
      case "spaceSearch": {
        location.hash = "#/space" + ((v.q || "").trim() ? "?q=" + encodeURIComponent(v.q.trim()) : "");
        break;
      }
      case "verifyForm": {
        const code = (v.code || "").trim().toUpperCase();
        if (!code) break;
        const h = "#/verify?c=" + encodeURIComponent(code);
        if (location.hash === h) route(); else location.hash = h;
        break;
      }
      case "libSearch": {
        const p = new URLSearchParams((location.hash.split("?")[1]) || "");
        v.q ? p.set("q", v.q) : p.delete("q");
        location.hash = "#/library" + (p.toString() ? "?" + p : "");
        break;
      }
      case "login": {
        const last = getLast();
        const contact = v.remembered ? (last && last.contact) : v.contact;
        const btn = f.querySelector("button.btn"); if (btn) btn.disabled = true;
        const r = await MH.cloud.signIn(contact, v.password, false);
        if (btn) btn.disabled = false;
        if (r.error) { toast(MH.cloud.msg(r.error), "warn"); break; }
        login(me(), !!v.remember);
        break;
      }
      case "profile": {
        const u = me(); if (!u) break;
        const phone = (v.phone || "").trim(), email = (v.email || "").trim();
        if (!isPhone(phone)) { toast("اكتب رقم هاتف صحيحًا (8 أرقام على الأقل)", "warn"); break; }
        if (email && !isEmail(email)) { toast("اكتب بريدًا إلكترونيًا صحيحًا، أو اترك الخانة فارغة", "warn"); break; }
        u.name = v.name.trim(); u.phone = normPhone(phone); if (email) u.email = email.toLowerCase();
        save(); toast("تم حفظ بياناتك"); route();
        break;
      }
      case "changePw": {
        const u = me(); if (!u) break;
        if (v.next !== v.confirm) { toast("كلمتا المرور الجديدتان غير متطابقتين", "warn"); break; }
        const r = await MH.cloud.changeMyPassword(v.current, v.next);
        if (r.error) { toast(MH.cloud.msg(r.error), "warn"); break; }
        delete u.mustChangePw;
        save(); toast("تم تغيير كلمة المرور"); route();
        break;
      }
      case "register": {
        if (!regOpen()) { toast("التسجيل مغلق حاليًا", "warn"); break; }
        const phone = (v.phone || "").trim();
        if (!isPhone(phone)) { toast("اكتب رقم هاتف صحيحًا (8 أرقام على الأقل)", "warn"); break; }
        const btn = f.querySelector("button.btn"); if (btn) btn.disabled = true;
        const r = await MH.cloud.register({ name: v.name.trim(), phone: normPhone(phone), email: phoneMail(normPhone(phone)), password: v.password });
        if (btn) btn.disabled = false;
        if (r.error) { toast(MH.cloud.msg(r.error), "warn"); break; }
        login(me(), !!v.remember);
        break;
      }
      case "quizForm": {
        const cid = f.dataset.course, unit = f.dataset.unit || "";
        const c0 = program(cid);
        const c = unit ? { quiz: (stageOf(c0, unit) || {}).quiz || [] } : c0;
        const key = unit ? stageKey(cid, unit) : cid;
        const answers = c.quiz.map((q, i) => Number(v["q" + i]));
        const miss = c.quiz.findIndex((q, i) => v["q" + i] === undefined);
        if (miss >= 0) { toast(`لم تجب عن السؤال ${arNum(miss + 1)} بعد`, "warn"); if (f.classList.contains("stepper")) qsShow(miss); break; }
        const fbtn = f.querySelector("[data-final]");
        if (fbtn && !confirmTap(fbtn, "تأكيد التسليم؟ لا يمكن التعديل بعده — اضغط مرة أخرى")) break;
        if (MH.cloud.online && MH.cloud.online()) {
          const btn = f.querySelector("button.btn"); if (btn) btn.disabled = true;
          const r = unit ? await MH.cloud.submitStage(cid, unit, answers) : await MH.cloud.submitQuiz(cid, answers);
          if (btn) btn.disabled = false;
          if (r.error) { toast(MH.cloud.msg(r.error), "warn"); break; }
        } else {
          /* النسخة المحلية دون خادم (للتجربة فقط) */
          const score = c.quiz.reduce((s, q, i) => s + (answers[i] === q.answer ? 1 : 0), 0);
          me().results[key] = { score, total: c.quiz.length, date: today(), answers };
          save();
        }
        lsSet(qsDraftKey(f), "");
        const rk = me().results[key];
        toast(rk && rk.pending ? "تم تسليم إجاباتك، وتُعلَن النتيجة بعد مراجعة الإدارة" : passed(rk) ? "أحسنت! نجحت في الاختبار" : "لم تبلغ ٦٠٪؛ راجع الدروس وأعد المحاولة", rk && (rk.pending || passed(rk)) ? "ok" : "warn");
        const qh = unit ? `#/student/stage/${cid}/${unit}` : "#/student/quiz/" + cid;
        if (location.hash === qh) route(); else location.hash = qh;
        break;
      }
    }
  });

  window.addEventListener("hashchange", route);
  /* تثبيت المنصة كتطبيق (PWA): عامل الخدمة، وزر التثبيت */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
  }
  window.addEventListener("beforeinstallprompt", (ev) => { ev.preventDefault(); installEvt = ev; fillInstall(); });
  window.addEventListener("appinstalled", () => { installEvt = null; lsSet("mahajja-install-x", "1"); fillInstall(); toast("تم تثبيت المنصة على جهازك"); });
  /* رقم الإصدار المنشور (يُختم تلقائيًا عند كل نشر) ليعرف المستخدم أي نسخة يشاهد */
  (() => {
    const m = document.querySelector('meta[name="build"]');
    const v = m && m.content && m.content !== "__BUILD__" ? m.content : "محلي";
    const el = $("#buildVer"); if (el) el.innerHTML = "الإصدار <bdi dir=\"ltr\">" + esc(v) + "</bdi>";
  })();
  { const fh = $("#footHijri"); if (fh) fh.textContent = hijriToday() || ""; }
  $("#year").textContent = new Date().getFullYear().toLocaleString("ar", { useGrouping: false });
  MH.cloud.whenReady(route);
})();
