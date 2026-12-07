/* المصحف الشريف (ورش · قالون · حفص) · الأذكار من حصن المسلم · المسبحة · الأسئلة الدينية
   النصوص تُحمَّل كما هي من ملفات المصادر (assets/quran · assets/adhkar) دون أي تعديل. */
(function () {
  "use strict";
  const RW = { warsh: "ورش عن نافع", qaloon: "قالون عن نافع", hafs: "حفص عن عاصم" };
  const RW_SHORT = { warsh: "ورش", qaloon: "قالون", hafs: "حفص" };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* */ } },
    json(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } },
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ar = (n) => Number(n).toLocaleString("ar");
  const cache = {};
  const load = (url) => cache[url] || (cache[url] = fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete cache[url]; throw e; }));
  const riwaya = () => { const r = ls.get("mahajja-riwaya", "warsh"); return RW[r] ? r : "warsh"; };
  const quran = (r) => load("assets/quran/" + r + ".json");
  const hisn = () => load("assets/adhkar/hisn.json");
  const loading = `<p class="mx-loading"><span class="mx-spin"></span> جارٍ التحميل…</p>`;
  const failed = `<p class="mx-loading">تعذّر التحميل. تحقّقوا من الاتصال ثم أعيدوا المحاولة.</p>`;
  const back = (href, label) => `<a class="mx-back" href="${href}">› ${label}</a>`;

  /* ================= المصحف ================= */
  function mushafIndex(h) {
    const r = riwaya();
    const last = ls.json("mahajja-mushaf-last", null);
    return `
    ${h.pageHead("المصحف الشريف", "اقرؤوا القرآن الكريم برواية ورش أو قالون أو حفص، بنصّ مجمع الملك فهد لطباعة المصحف الشريف وخطّه.", [["الرئيسية", "#/"], ["فضاء الطلاب", "#/space"], ["المصحف الشريف"]])}
    <section class="wrap section narrow mx">
      <div class="mx-seg" role="radiogroup" aria-label="اختيار الرواية">${Object.keys(RW).map((k) => `
        <button type="button" role="radio" aria-checked="${k === r}" class="${k === r ? "on" : ""}" data-mx-rw="${k}"><b>${RW_SHORT[k]}</b><small>${RW[k].replace(RW_SHORT[k] + " ", "")}</small></button>`).join("")}</div>
      ${last && last.s ? `<a class="mx-cont" href="#/mushaf/s/${last.s}?a=${last.a || 1}"><span class="mx-cont-ic">${h.ic("book")}</span><span><small>تابعوا القراءة</small><b id="mxContT">سورة رقم ${ar(last.s)} · الآية ${ar(last.a || 1)}</b></span><i>‹</i></a>` : ""}
      <div class="mx-tabs" role="tablist"><button type="button" class="on" data-mx-tab="s">السور</button><button type="button" data-mx-tab="j">الأجزاء</button><button type="button" data-mx-tab="h">الأحزاب</button></div>
      <input class="mx-filter" type="search" id="mxFilter" placeholder="ابحثوا باسم السورة أو رقمها…" aria-label="بحث عن سورة">
      <div id="mxList">${loading}</div>
      <p class="mx-src">ⓘ النصّ والخطّ من إصدارات <b>مجمع الملك فهد لطباعة المصحف الشريف</b> بالمدينة المنورة (رواية ${RW[r]}).</p>
    </section>`;
  }
  async function mountMushafIndex(h) {
    const r = riwaya();
    const box = document.getElementById("mxList");
    let d;
    try { d = await quran(r); } catch (e) { box.innerHTML = failed; return; }
    if (!document.body.contains(box)) return;
    const last = ls.json("mahajja-mushaf-last", null);
    const ct = document.getElementById("mxContT");
    if (ct && last && d.s[last.s - 1]) ct.textContent = "سورة " + d.s[last.s - 1][0] + " · الآية " + ar(last.a || 1);
    const surahs = d.s.map((s, i) => `<a class="mx-row" href="#/mushaf/s/${i + 1}" data-q="${esc(s[0] + " " + (i + 1))}"><span class="mx-num">${ar(i + 1)}</span><b class="mx-name">${esc(s[0])}</b><small>${ar(s[1].length)} آية</small></a>`).join("");
    const juz = d.j.map((j, i) => `<a class="mx-row" href="#/mushaf/j/${i + 1}" data-q="${ar(i + 1)} ${i + 1}"><span class="mx-num">${ar(i + 1)}</span><b class="mx-name">الجزء ${ar(i + 1)}</b><small>يبدأ من ${esc(d.s[j[0] - 1][0])} · ${ar(j[1])}</small></a>`).join("");
    const hizb = (d.h || []).map((x, i) => `<a class="mx-row" href="#/mushaf/h/${i + 1}" data-q="${ar(i + 1)} ${i + 1}"><span class="mx-num">${ar(i + 1)}</span><b class="mx-name">الحزب ${ar(i + 1)}</b><small>يبدأ من ${esc(d.s[x[0] - 1][0])} · ${ar(x[1])}</small></a>`).join("");
    let tab = "s";
    const paint = () => {
      box.innerHTML = `<div class="mx-list">${tab === "s" ? surahs : tab === "j" ? juz : hizb}</div>`;
      filter();
    };
    const fl = document.getElementById("mxFilter");
    const filter = () => {
      const q = (fl.value || "").trim().replace(/[ًٌٍَُِّْـ]/g, "");
      box.querySelectorAll(".mx-row").forEach((a) => { a.hidden = !!q && !a.dataset.q.replace(/[ًٌٍَُِّْ]/g, "").includes(q); });
    };
    fl.addEventListener("input", filter);
    document.querySelectorAll("[data-mx-tab]").forEach((b) => b.addEventListener("click", () => {
      tab = b.dataset.mxTab;
      document.querySelectorAll("[data-mx-tab]").forEach((x) => x.classList.toggle("on", x === b));
      fl.placeholder = tab === "s" ? "ابحثوا باسم السورة أو رقمها…" : tab === "j" ? "رقم الجزء…" : "رقم الحزب…";
      paint();
    }));
    paint();
  }

  const pagesMode = () => ls.get("mahajja-mushaf-mode", "pages") === "pages";
  function mushafRead(h, kind, n) {
    const r = riwaya();
    return `
    <section class="mx-read rw-${r}">
      <div class="mx-bar">
        ${back("#/mushaf", "الفهرس")}
        <b class="mx-bar-t" id="mxTitle">${kind === "j" ? "الجزء " + ar(n) : kind === "h" ? "الحزب " + ar(n) : "…"}</b>
        <button type="button" class="mx-mode" id="mxListen" title="استماع للسورة" aria-label="استماع للسورة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-7h3zM3 19a2 2 0 0 0 2 2h1v-7H3z"/></svg></button>
        <button type="button" class="mx-mode" id="mxMode" title="${pagesMode() ? "عرض متصل" : "عرض الصفحات"}" aria-label="${pagesMode() ? "عرض متصل" : "عرض الصفحات"}">${pagesMode() ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10h16M4 14h16M4 18h10"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13"/></svg>'}</button>
        <button type="button" class="mx-tj${ls.get("mahajja-tajweed", "") === "1" ? " on" : ""}" id="mxTj" aria-pressed="${ls.get("mahajja-tajweed", "") === "1"}" title="ألوان التجويد"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="9" r="2.2" fill="#D9453E" stroke="none"/><circle cx="14" cy="7" r="2.2" fill="#3FA866" stroke="none"/><circle cx="17" cy="12.5" r="2.2" fill="#3B85C2" stroke="none"/><path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.7-.9 1.4-1.8-.4-1.1.3-2.2 1.5-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z"/></svg><span>تجويد</span></button>
        <span class="mx-size"><button type="button" data-mx-size="-1" aria-label="تصغير الخط" title="تصغير الخط"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h7M6 8.5 9.5 12 6 15.5M22 12h-7M18 8.5 14.5 12 18 15.5"/></svg></button><button type="button" data-mx-size="1" aria-label="تكبير الخط" title="تكبير الخط"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 12H2M5.5 8.5 2 12l3.5 3.5M14.5 12H22M18.5 8.5 22 12l-3.5 3.5"/></svg></button></span>
      </div>
      <div class="mx-rwline">رواية ${RW[r]} · <a href="#/mushaf">تغيير الرواية</a></div>
      <div class="mx-legend" id="mxLegend" hidden></div>
      <div class="mx-page${pagesMode() ? " pmode" : ""}" id="mxPage">${loading}</div>
      <nav class="mx-pn" id="mxPN"></nav>
    </section>`;
  }
  /* رسم النص بمحرّك HarfBuzz نفسه على كل الأجهزة: خطوط المجمع (ورش وقالون خاصة)
     لا تُظهر النقاط والحركات صحيحة بمحرّك خطوط آبل، فنرسم كل كلمة رسمًا متجهيًا. */
  const FONT_FILE = { warsh: "warsh.10.ttf", qaloon: "qaloon.10.ttf", hafs: "hafs.18.ttf" };
  let hbMod = null;
  const shapers = {};
  const shaper = (r) => shapers[r] || (shapers[r] = (async () => {
    hbMod = hbMod || import(new URL("assets/vendor/harfbuzz/index.mjs", location.href).href);
    const hb = await hbMod;
    const buf = await fetch("assets/quran/fonts/" + FONT_FILE[r]).then((x) => { if (!x.ok) throw new Error(x.status); return x.arrayBuffer(); });
    const face = new hb.Face(new hb.Blob(buf), 0);
    const font = new hb.Font(face);
    const upem = face.upem;
    const ext = font.hExtents();
    const asc = ext.ascender, desc = ext.descender; // desc سالب
    const H = (asc - desc) / upem;
    let defs = document.getElementById("mxDefs");
    if (!defs) { document.body.insertAdjacentHTML("beforeend", `<svg id="mxDefs" width="0" height="0" style="position:absolute;width:0;height:0" aria-hidden="true"><defs></defs></svg>`); defs = document.getElementById("mxDefs"); }
    const D = defs.querySelector("defs");
    const have = new Set();
    const words = new Map();
    const word = (txt, colors) => {
      const key = colors ? txt + "|" + colors.join(",") : txt;
      let out = words.get(key);
      if (out) return out;
      const b = new hb.Buffer();
      b.addText(txt);
      b.guessSegmentProperties();
      if (colors && b.setClusterLevel) b.setClusterLevel(hb.ClusterLevel.CHARACTERS);
      hb.shape(font, b);
      const inf = b.getGlyphInfos(), pos = b.getGlyphPositions();
      let x = 0, uses = "", add = "";
      for (let i = 0; i < inf.length; i++) {
        const g = inf[i].codepoint, p = pos[i];
        const id = "q" + r + g;
        if (!have.has(id)) { have.add(id); const path = font.glyphToPath(g); if (path) add += `<path id="${id}" d="${path}"/>`; }
        const col = colors && colors[inf[i].cluster];
        if (have.has(id)) uses += `<use href="#${id}" x="${x + p.xOffset}" y="${p.yOffset}"${col ? ` fill="${col}"` : ""}/>`;
        x += p.xAdvance;
      }
      if (b.destroy) b.destroy();
      if (add) D.insertAdjacentHTML("beforeend", add);
      out = `<svg class="qw" viewBox="0 ${-asc} ${x} ${asc - desc}" style="width:${(x / upem).toFixed(3)}em;height:${H.toFixed(3)}em" aria-hidden="true"><g transform="scale(1,-1)">${uses}</g></svg>`;
      words.set(key, out);
      return out;
    };
    /* colorOf(رقم الكلمة، موضعها في الآية، نصها) ← مصفوفة ألوان لكل حرف أو null */
    const line = (txt, colorOf) => {
      const out = []; const re = /[^ \u00a0]+/g; let m, wi = 0;
      while ((m = re.exec(txt))) out.push(word(m[0], colorOf ? colorOf(wi++, m.index, m[0]) : null));
      return out.join(" ");
    };
    return { line };
  })().catch((e) => { delete shapers[r]; throw e; }));
  let SH = null; // المُشكِّل الجاهز للرواية الحالية (أو null فيُعرض النص بالخط مباشرة)
  /* ألوان التجويد: حفص (كل الأحكام) · ورش وقالون (علامات مصحف المجمع الملوّنة) */
  let TJ = null;
  const tjLegend = () => (TJ = TJ || {}, TJ.legend || (TJ.legend = load("assets/quran/tajweed/legend.json")));
  async function loadTajweed(r, surahs) {
    const legend = await tjLegend();
    const col = {}; legend[r].forEach((x, i) => { col[r === "hafs" ? i : x[0]] = x[2]; });
    if (r === "hafs") {
      const per = {};
      await Promise.all(surahs.map(async (s) => { per[s] = await load("assets/quran/tajweed/hafs/" + String(s).padStart(3, "0") + ".json"); }));
      return { r, legend: legend[r], col, per };
    }
    return { r, legend: legend[r], col, rules: await load("assets/quran/tajweed/" + r + ".json") };
  }
  let TJA = null; // بيانات التجويد المحمّلة للعرض الحالي
  const isLetter = (c) => /\p{Lo}/u.test(c);
  const colorFn = (s, a) => {
    if (!TJA) return null;
    if (TJA.r === "hafs") {
      const fl = TJA.per[s] && TJA.per[s][a - 1];
      if (!fl || !fl.length) return null;
      return (wi, off, w) => {
        let c = null;
        for (let k = 0; k < fl.length; k += 3) {
          const st = fl[k], en = fl[k + 1];
          if (en <= off || st >= off + w.length) continue;
          c = c || new Array(w.length).fill(0);
          for (let i = Math.max(st, off); i < Math.min(en, off + w.length); i++) c[i - off] = TJA.col[fl[k + 2]];
        }
        return c;
      };
    }
    const ay = TJA.rules[s] && TJA.rules[s][a];
    if (!ay) return null;
    return (wi, off, w) => {
      const rs = ay[wi]; if (!rs) return null;
      const c = new Array(w.length).fill(0); let li = -1;
      for (let i = 0; i < w.length; i++) {
        if (isLetter(w[i])) li++;
        for (const [code, f, l] of rs) if (f < 0 || (li >= f && li <= l)) c[i] = TJA.col[code];
      }
      return c;
    };
  };
  const qtxt = (t, s, a) => (SH ? SH.line(t, s ? colorFn(s, a) : null) : esc(t));

  const surahHead = (d, si, r) => {
    const name = d.s[si - 1][0];
    const bas = si !== 9 && !(r === "hafs" && si === 1);
    return `<header class="mx-sh"><span>سورة ${esc(name)}</span></header>${bas ? `<p class="mx-bas" aria-label="${esc(d.b)}">${qtxt(d.b)}</p>` : ""}`;
  };
  const ayat = (d, si, from, to) => d.s[si - 1][1].slice(from - 1, to).map((t, k) => `<span class="mx-a" id="a${si}-${from + k}" data-s="${si}" data-a="${from + k}" aria-label="${esc(t)}">${qtxt(t, si, from + k)}</span> `).join("");
  async function mountMushafRead(h, kind, n, params) {
    const r = riwaya();
    const page = document.getElementById("mxPage");
    let d;
    try { d = await quran(r); } catch (e) { page.innerHTML = failed; return; }
    try { SH = await shaper(r); } catch (e) { SH = null; }
    /* السور المعروضة (لتحميل بيانات التجويد) */
    const Lh = kind === "h" ? d.h || [] : d.j;
    const range = kind === "s" ? [n] : (() => { const st = Lh[n - 1], en = Lh[n] || [114, 1]; const out = []; if (st) for (let x = st[0]; x <= en[0] && x <= 114; x++) out.push(x); return out; })();
    TJA = null;
    const tjOn = ls.get("mahajja-tajweed", "") === "1" && !!SH;
    if (tjOn) { try { TJA = await loadTajweed(r, range); } catch (e) { TJA = null; } }
    if (!document.body.contains(page)) return;
    const lg = document.getElementById("mxLegend");
    if (lg) {
      lg.hidden = !TJA;
      if (TJA) lg.innerHTML = `<div class="mx-lg-chips">${TJA.legend.filter((x, i, arr) => arr.findIndex((y) => y[2] === x[2]) === i || r !== "hafs").map((x) => `<span><i style="background:${x[2]}"></i>${esc(r === "hafs" ? hafsName(x, TJA.legend) : x[1])}</span>`).join("")}</div>
        <small>${r === "hafs" ? "تلوين آلي مساعد على التعلّم لأحكام رواية حفص، وليس بديلًا عن التلقّي من المعلّم." : "الألوان من علامات مصحف مجمع الملك فهد لرواية " + RW_SHORT[r] + "، وتبيّن مواضع الخلاف مع رواية حفص وأحكامًا خاصة بالرواية."}</small>`;
    }
    page.classList.toggle("hbr", !!SH);
    const pn = document.getElementById("mxPN");
    bindBar(h, kind, n, page);
    bindListen(d);
    if (pagesMode() && d.p) {
      if (lg) lg.hidden = true;
      pn.innerHTML = "";
      let sa;
      if (kind === "p") sa = null;
      else if (kind === "s") sa = [n, 1];
      else { const L = kind === "h" ? d.h || [] : d.j; sa = L[n - 1]; }
      const ta0 = params && Number(params.get("a")), ts0 = params && Number(params.get("s"));
      if (ta0 >= 1) sa = [ts0 || (kind === "s" ? n : sa ? sa[0] : 1), ta0];
      const pg = kind === "p" && !(ta0 >= 1) ? n : sa && d.p[sa[0] - 1] ? d.p[sa[0] - 1][sa[1] - 1] || 1 : 1;
      return mountPages(h, d, r, page, pg);
    }
    let html = "";
    if (kind === "s") {
      if (!(n >= 1 && n <= 114)) { page.innerHTML = failed; return; }
      document.getElementById("mxTitle").textContent = "سورة " + d.s[n - 1][0];
      document.title = "سورة " + d.s[n - 1][0] + " — المصحف الشريف";
      html = surahHead(d, n, r) + `<p class="mx-text">${ayat(d, n, 1, d.s[n - 1][1].length)}</p>`;
      pn.innerHTML = (n > 1 ? `<a class="btn ghost" href="#/mushaf/s/${n - 1}">› ${esc(d.s[n - 2][0])}</a>` : "<span></span>") + (n < 114 ? `<a class="btn ghost" href="#/mushaf/s/${n + 1}">السورة التالية: ${esc(d.s[n][0])} ‹</a>` : "");
    } else {
      const L = kind === "h" ? d.h || [] : d.j, U = kind === "h" ? "الحزب" : "الجزء";
      if (!(n >= 1 && n <= L.length)) { page.innerHTML = failed; return; }
      const [s0, a0] = L[n - 1];
      const end = L[n] ? [L[n][0], L[n][1]] : [115, 1];
      for (let s = s0; s <= Math.min(end[0], 114); s++) {
        const from = s === s0 ? a0 : 1;
        const to = s === end[0] ? end[1] - 1 : d.s[s - 1][1].length;
        if (to < from) continue;
        html += (from === 1 ? surahHead(d, s, r) : "") + `<p class="mx-text">${ayat(d, s, from, to)}</p>`;
      }
      document.title = U + " " + ar(n) + " — المصحف الشريف";
      pn.innerHTML = (n > 1 ? `<a class="btn ghost" href="#/mushaf/${kind}/${n - 1}">› ${U} ${ar(n - 1)}</a>` : "<span></span>") + (n < L.length ? `<a class="btn ghost" href="#/mushaf/${kind}/${n + 1}">${U} ${ar(n + 1)} ‹</a>` : "");
    }
    page.innerHTML = html;
    applySize();
    /* الانتقال إلى آخر آية مقروءة */
    const ta = params && Number(params.get("a"));
    const ts = params && Number(params.get("s"));
    if (ta > 1) { const el = page.querySelector(ts ? `[data-s="${ts}"][data-a="${ta}"]` : `[data-a="${ta}"]`); if (el) setTimeout(() => { el.scrollIntoView({ block: "center" }); el.classList.add("hl"); }, 60); }
    /* حفظ موضع القراءة */
    if ("IntersectionObserver" in window) {
      let t;
      const io = new IntersectionObserver((es) => {
        const vis = es.filter((e) => e.isIntersecting).map((e) => e.target);
        if (!vis.length) return;
        const el = vis[0];
        clearTimeout(t);
        t = setTimeout(() => ls.set("mahajja-mushaf-last", JSON.stringify({ r, s: +el.dataset.s, a: +el.dataset.a })), 400);
      }, { rootMargin: "-30% 0px -60% 0px" });
      page.querySelectorAll(".mx-a").forEach((el) => io.observe(el));
    }
    if (kind === "s" && !(ta > 1)) ls.set("mahajja-mushaf-last", JSON.stringify({ r, s: n, a: 1 }));
  }
  /* أزرار الشريط: ألوان التجويد · نمط العرض — إعادة الرسم من الموضع نفسه */
  function bindBar(h, kind, n, page) {
    const here = () => {
      if (page.classList.contains("pmode")) { const f = curPageFirst(); return new URLSearchParams(f ? "s=" + f[0] + "&a=" + f[1] : ""); }
      const vis = [...page.querySelectorAll(".mx-a")].find((el) => el.getBoundingClientRect().bottom > 120);
      return new URLSearchParams(vis ? "s=" + vis.dataset.s + "&a=" + vis.dataset.a : "");
    };
    const tb = document.getElementById("mxTj");
    if (tb && !tb.dataset.bound) {
      tb.dataset.bound = "1";
      tb.addEventListener("click", () => {
        const on = ls.get("mahajja-tajweed", "") !== "1";
        ls.set("mahajja-tajweed", on ? "1" : "0");
        tb.classList.toggle("on", on); tb.setAttribute("aria-pressed", on);
        const at = here(); page.innerHTML = loading;
        mountMushafRead(h, kind, n, at);
      });
    }
    const mb = document.getElementById("mxMode");
    if (mb && !mb.dataset.bound) {
      mb.dataset.bound = "1";
      mb.addEventListener("click", () => {
        const at = here();
        ls.set("mahajja-mushaf-mode", pagesMode() ? "scroll" : "pages");
        const sa = at.get("a") ? "?s=" + at.get("s") + "&a=" + at.get("a") : "";
        const nh = "#/mushaf/s/" + (at.get("s") || 1) + sa.replace(/^\?s=\d+&/, "?");
        if (location.hash === nh) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = nh;
      });
    }
  }

  /* ================= عرض الصفحات (مثل المصحف المطبوع) ================= */
  const LG_SHORT = { hafs: { "#B4B4B4": "لا يُلفظ", "#45BC73": "غنّة", "#1FAA94": "إخفاء مفخّم", "#75B233": "إقلاب", "#78CCF9": "قلقلة", "#3B85C2": "تفخيم", "#B98C2F": "مدّ حركتان", "#E37935": "مدّ الوقف", "#EB51AA": "مدّ منفصل", "#D9453E": "مدّ متصل", "#AE2517": "مدّ لازم" },
    q: { khilaf_harf: "خلاف حفص", idgham: "إدغام", taqlil: "تقليل", madd_badal: "مدّ البدل", raa_muraqqaqah: "راء مرققة", lam_mughallazah: "لام مغلظة", madd_leen: "مدّ اللين", silah_meem: "صلة الميم" } };
  const Q_RULE = { m: "khilaf_harf", b: "idgham", r: "taqlil", c: "madd_badal", g: "raa_muraqqaqah", l: "lam_mughallazah", y: "madd_leen", o: "silah_meem" };
  const legendLine = () => {
    if (!TJA) return "";
    const seen = new Set();
    const items = TJA.legend.filter((x) => (seen.has(x[2]) ? false : seen.add(x[2])));
    return `<div class="pg-lg">${items.map((x) => `<span><i style="background:${x[2]}"></i>${esc(TJA.r === "hafs" ? LG_SHORT.hafs[x[2]] || x[1] : LG_SHORT.q[Q_RULE[x[0]]] || x[1])}</span>`).join("")}</div>`;
  };
  let PG = null; // حالة عارض الصفحات
  const curPageFirst = () => (PG ? (PG.byPage[PG.cur] || [])[0] : null);
  function mountPages(h, d, r, page, start) {
    const byPage = [];
    d.p.forEach((arr, si) => arr.forEach((pg, ai) => { (byPage[pg] = byPage[pg] || []).push([si + 1, ai + 1]); }));
    const N = byPage.length - 1;
    const juzOf = (s, a) => { let j = 1; d.j.forEach((x, i) => { if (s > x[0] || (s === x[0] && a >= x[1])) j = i + 1; }); return j; };
    const hizbOf = (s, a) => { let k = 1; (d.h || []).forEach((x, i) => { if (s > x[0] || (s === x[0] && a >= x[1])) k = i + 1; }); return k; };
    PG = { byPage, cur: Math.min(Math.max(1, start), N), N };
    page.innerHTML = `<div class="mx-pager" id="mxPager" dir="rtl">${Array.from({ length: N }, (_, i) => `<section class="mx-pg" data-pg="${i + 1}" aria-label="الصفحة ${ar(i + 1)}"></section>`).join("")}</div>`;
    const pager = document.getElementById("mxPager");
    const slots = pager.children;
    const fitH = () => {
      const nav = document.querySelector(".bottom-nav");
      const bottom = nav && getComputedStyle(nav).display !== "none" ? nav.getBoundingClientRect().height : 0;
      const top = pager.getBoundingClientRect().top + window.scrollY;
      pager.style.height = Math.max(360, window.innerHeight - top - bottom - 10) + "px";
    };
    fitH();
    const rendered = new Set();
    const renderPage = async (p) => {
      if (p < 1 || p > N || rendered.has(p)) return;
      rendered.add(p);
      const list = byPage[p];
      if (ls.get("mahajja-tajweed", "") === "1" && SH) {
        try {
          const surahs = [...new Set(list.map((x) => x[0]))];
          if (!TJA || TJA.r !== r) TJA = await loadTajweed(r, surahs);
          else if (r === "hafs") await Promise.all(surahs.filter((x) => !TJA.per[x]).map(async (x) => { TJA.per[x] = await load("assets/quran/tajweed/hafs/" + String(x).padStart(3, "0") + ".json"); }));
        } catch (e) { /* بلا ألوان */ }
      }
      let body = "", open = false;
      list.forEach(([s, a]) => {
        if (a === 1) { if (open) body += "</p>"; body += surahHead(d, s, r); open = false; }
        if (!open) { body += `<p class="mx-text">`; open = true; }
        body += ayat(d, s, a, a);
      });
      if (open) body += "</p>";
      const [fs, fa] = list[0];
      const el = slots[p - 1];
      el.innerHTML = `<header class="pg-h"><span>سورة ${esc(d.s[fs - 1][0])}</span><span>الجزء ${ar(juzOf(fs, fa))} · الحزب ${ar(hizbOf(fs, fa))}</span></header>
        <div class="pg-b"><div class="pg-in">${body}</div></div>
        <footer class="pg-f">${legendLine()}<b>${ar(p)}</b></footer>`;
      fit(el);
    };
    const fit = (el) => {
      const box = el.querySelector(".pg-b"), inner = el.querySelector(".pg-in");
      if (!box || !inner) return;
      let fsz = 2.2;
      inner.style.fontSize = fsz + "rem";
      for (let k = 0; k < 24 && inner.scrollHeight > box.clientHeight && fsz > 0.9; k++) { fsz *= 0.94; inner.style.fontSize = fsz.toFixed(3) + "rem"; }
    };
    const unrender = (p) => { if (rendered.has(p)) { rendered.delete(p); slots[p - 1].innerHTML = ""; } };
    const show = (p) => {
      PG.cur = p;
      for (let k = p - 2; k <= p + 2; k++) renderPage(k);
      rendered.forEach((k) => { if (Math.abs(k - p) > 4) unrender(k); });
      const f = byPage[p][0];
      const t = document.getElementById("mxTitle");
      if (t) t.textContent = "سورة " + d.s[f[0] - 1][0];
      const nn = document.getElementById("pgNum"); if (nn) nn.textContent = "صفحة " + ar(p) + " من " + ar(N);
      ls.set("mahajja-mushaf-last", JSON.stringify({ r, s: f[0], a: f[1] }));
    };
    const go = (p, smooth) => { p = Math.min(Math.max(1, p), N); slots[p - 1].scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "nearest", inline: "start" }); show(p); };
    let tm;
    pager.addEventListener("scroll", () => {
      clearTimeout(tm);
      tm = setTimeout(() => { const p = Math.round(Math.abs(pager.scrollLeft) / pager.clientWidth) + 1; if (p !== PG.cur) show(p); }, 90);
    }, { passive: true });
    const key = (e) => { if (!document.body.contains(pager)) return document.removeEventListener("keydown", key); if (e.key === "ArrowLeft") go(PG.cur + 1, true); if (e.key === "ArrowRight") go(PG.cur - 1, true); };
    document.addEventListener("keydown", key);
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (!document.body.contains(pager)) return; fitH(); rendered.forEach((k) => fit(slots[k - 1])); go(PG.cur); }, 200); });
    requestAnimationFrame(() => go(PG.cur));
  }
  /* أسماء مجمّعة لألوان حفص (اللون الواحد قد يجمع أكثر من حكم) */
  const HAFS_GROUP = { "#B4B4B4": "ما لا يُلفظ وإدغام بلا غنّة", "#45BC73": "غنّة (إدغام بغنّة وإخفاء)", "#B98C2F": "مدّ طبيعي (حركتان)" };
  const hafsName = (x) => HAFS_GROUP[x[2]] || x[1];
  const SIZES = [1.35, 1.55, 1.8, 2.05, 2.35, 2.7];
  function applySize() {
    const i = Math.min(SIZES.length - 1, Math.max(0, +ls.get("mahajja-mushaf-size", 3)));
    const p = document.getElementById("mxPage");
    if (p) p.style.setProperty("--mx-fs", SIZES[i] + "rem");
  }

  /* ================= الأذكار (حصن المسلم) ================= */
  const MAIN = ["أذكار الصباح والمساء", "أذكار النوم", "أذكار الاستيقاظ من النوم", "الأذكار بعد السلام من الصلاة", "الذكر عند الخروج من المنزل", "الذكر عند دخول المنزل", "دعاء دخول المسجد", "دعاء الخروج من المسجد", "أذكار الآذان", "دعاء الهم والحزن", "دعاء الكرب", "دعاء صلاة الاستخارة"];
  const SRC = `<p class="mx-src">ⓘ من كتاب <b>«حصن المسلم من أذكار الكتاب والسنة»</b> للشيخ سعيد بن علي بن وهف القحطاني رحمه الله.</p>`;
  function adhkarIndex(h) {
    return `
    ${h.pageHead("الأذكار — حصن المسلم", "أذكار اليوم والليلة والأدعية المأثورة، مع عدّاد لكل ذكر.", [["الرئيسية", "#/"], ["نور بيت المسلم", "#/noor"], ["الأذكار"]])}
    <section class="wrap section narrow mx">
      <a class="mx-cont tb-link" href="#/tasbih/adhkar"><span class="mx-cont-ic">${h.ic("heart") || ""}</span><span><small>سبحان الله · الحمد لله · الله أكبر…</small><b>مسبحة الأذكار</b></span><i>‹</i></a>
      <input class="mx-filter" type="search" id="mxFilter" placeholder="ابحثوا عن ذكر أو دعاء…" aria-label="بحث في الأذكار">
      <div id="mxList">${loading}</div>
      ${SRC}
    </section>`;
  }
  async function mountAdhkarIndex() {
    const box = document.getElementById("mxList");
    let d;
    try { d = await hisn(); } catch (e) { box.innerHTML = failed; return; }
    if (!document.body.contains(box)) return;
    const row = (c, i) => `<a class="mx-row" href="#/adhkar/${i + 1}" data-q="${esc(c[0])}"><span class="mx-num">${ar(i + 1)}</span><b class="mx-name">${esc(c[0])}</b><small>${ar(c[1].length)}</small></a>`;
    const main = d.c.map((c, i) => [c, i]).filter(([c]) => MAIN.includes(c[0]));
    box.innerHTML = `<h2 class="mx-h">الأذكار اليومية</h2><div class="mx-chips">${main.map(([c, i]) => `<a href="#/adhkar/${i + 1}">${esc(c[0])}</a>`).join("")}</div>
      <h2 class="mx-h">جميع الأبواب <small>(${ar(d.c.length)})</small></h2><div class="mx-list">${d.c.map(row).join("")}</div>`;
    const fl = document.getElementById("mxFilter");
    fl.addEventListener("input", () => {
      const q = fl.value.trim().replace(/[ًٌٍَُِّْ]/g, "");
      box.querySelectorAll(".mx-row").forEach((a) => { a.hidden = !!q && !a.dataset.q.replace(/[ًٌٍَُِّْ]/g, "").includes(q); });
      box.querySelectorAll(".mx-chips, .mx-h:first-child").forEach((x) => { x.hidden = !!q; });
    });
  }
  function adhkarCat(h, n) {
    return `
    <section class="wrap section narrow mx">
      <div class="mx-bar">${back("#/adhkar", "الأذكار")}<b class="mx-bar-t" id="mxTitle">…</b><button type="button" class="mx-reset" id="mxReset">إعادة العدّ</button></div>
      <div id="mxList">${loading}</div>
      <nav class="mx-pn" id="mxPN"></nav>
      ${SRC}
    </section>`;
  }
  async function mountAdhkarCat(h, n) {
    const box = document.getElementById("mxList");
    let d;
    try { d = await hisn(); } catch (e) { box.innerHTML = failed; return; }
    if (!document.body.contains(box)) return;
    const c = d.c[n - 1];
    if (!c) { box.innerHTML = failed; return; }
    document.getElementById("mxTitle").textContent = c[0];
    document.title = c[0] + " — حصن المسلم";
    box.innerHTML = c[1].map((x, i) => `
      <article class="dk" data-n="${x[1]}">
        <p class="dk-t">${esc(x[0])}</p>
        <div class="dk-f"><span class="dk-rep">${x[1] > 1 ? "يُقال " + ar(x[1]) + " مرات" : "مرة واحدة"}</span>
          <button type="button" class="dk-btn" data-i="${i}" aria-label="عدّ"><b>${ar(x[1])}</b></button></div>
      </article>`).join("");
    if (h.markQuran) h.markQuran(box);
    box.querySelectorAll(".dk-btn").forEach((b) => b.addEventListener("click", () => {
      const card = b.closest(".dk");
      let left = card.dataset.left != null ? +card.dataset.left : +card.dataset.n;
      if (left <= 0) return;
      left--;
      card.dataset.left = left;
      b.querySelector("b").textContent = left ? ar(left) : "✓";
      if (navigator.vibrate) navigator.vibrate(left ? 12 : [30, 60, 30]);
      if (!left) {
        card.classList.add("done");
        const nx = card.nextElementSibling;
        if (nx) setTimeout(() => nx.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
      }
    }));
    document.getElementById("mxReset").addEventListener("click", () => box.querySelectorAll(".dk").forEach((card) => {
      delete card.dataset.left; card.classList.remove("done"); card.querySelector(".dk-btn b").textContent = ar(card.dataset.n);
    }));
    const pn = document.getElementById("mxPN");
    pn.innerHTML = (n > 1 ? `<a class="btn ghost" href="#/adhkar/${n - 1}">› ${esc(d.c[n - 2][0])}</a>` : "<span></span>") + (d.c[n] ? `<a class="btn ghost" href="#/adhkar/${n + 1}">${esc(d.c[n][0])} ‹</a>` : "");
  }

  /* ================= المسبحة ================= */
  const PHRASES = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله", "سبحان الله وبحمده", "لا حول ولا قوة إلا بالله", "اللهم صلِّ على محمد"];
  /* مسبحتان: «حرّة» بلا ذكر محدد، و«مسبحة الأذكار» مع اختيار الذكر */
  const tbKey = (dk) => (dk ? "mahajja-tasbih-dk" : "mahajja-tasbih");
  function tasbih(h, dk) {
    const st = ls.json(tbKey(dk), { c: 0, t: 33, p: 0, total: 0 });
    return `
    ${dk ? h.pageHead("مسبحة الأذكار", "اختاروا الذكر ثم اضغطوا على الدائرة للعدّ.", [["الرئيسية", "#/"], ["نور بيت المسلم", "#/noor"], ["الأذكار", "#/adhkar"], ["مسبحة الأذكار"]])
      : h.pageHead("المسبحة", "عدّاد حرّ للتسبيح بلا ذكر محدد: اضغطوا على الدائرة للعدّ.", [["الرئيسية", "#/"], ["نور بيت المسلم", "#/noor"], ["المسبحة"]])}
    <section class="wrap section narrow mx tb">
      ${dk ? `<div class="tb-ph" id="tbPh">${PHRASES.map((p, i) => `<button type="button" class="${i === st.p ? "on" : ""}" data-p="${i}">${p}</button>`).join("")}</div>` : ""}
      <button type="button" class="tb-ring" id="tbRing" aria-label="تسبيحة">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="tb-bg"/><circle cx="60" cy="60" r="54" class="tb-fg" id="tbArc"/></svg>
        <span class="tb-in"><small id="tbPhT">${dk ? PHRASES[st.p] || PHRASES[0] : "اضغطوا للعدّ"}</small><b id="tbC">${ar(st.c)}</b><small id="tbT"></small></span>
      </button>
      <div class="tb-tg" role="radiogroup" aria-label="الهدف">${[33, 100, 0].map((t) => `<button type="button" data-t="${t}" class="${t === st.t ? "on" : ""}">${t ? ar(t) : "مفتوح"}</button>`).join("")}</div>
      <div class="tb-row"><span>المجموع: <b id="tbTot">${ar(st.total)}</b></span><button type="button" class="btn ghost" id="tbReset">تصفير العدّاد</button></div>
    </section>`;
  }
  function mountTasbih(dk) {
    const st = ls.json(tbKey(dk), { c: 0, t: 33, p: 0, total: 0 });
    const $ = (id) => document.getElementById(id);
    const save = () => ls.set(tbKey(dk), JSON.stringify(st));
    const L = 2 * Math.PI * 54;
    const paint = () => {
      $("tbC").textContent = ar(st.c);
      $("tbTot").textContent = ar(st.total);
      $("tbT").textContent = st.t ? "من " + ar(st.t) : "";
      if (dk) $("tbPhT").textContent = PHRASES[st.p] || PHRASES[0];
      const frac = st.t ? (st.c % st.t || (st.c ? st.t : 0)) / st.t : 0;
      $("tbArc").style.strokeDasharray = L;
      $("tbArc").style.strokeDashoffset = L * (1 - frac);
    };
    $("tbRing").addEventListener("click", () => {
      st.c++; st.total++;
      const hit = st.t && st.c % st.t === 0;
      if (navigator.vibrate) navigator.vibrate(hit ? [40, 80, 40] : 10);
      if (hit) { $("tbRing").classList.remove("pulse"); void $("tbRing").offsetWidth; $("tbRing").classList.add("pulse"); }
      save(); paint();
    });
    document.querySelectorAll(".tb-tg button").forEach((b) => b.addEventListener("click", () => {
      st.t = +b.dataset.t; st.c = 0;
      document.querySelectorAll(".tb-tg button").forEach((x) => x.classList.toggle("on", x === b));
      save(); paint();
    }));
    document.querySelectorAll("#tbPh button").forEach((b) => b.addEventListener("click", () => {
      st.p = +b.dataset.p; st.c = 0;
      document.querySelectorAll("#tbPh button").forEach((x) => x.classList.toggle("on", x === b));
      save(); paint();
    }));
    $("tbReset").addEventListener("click", () => { st.c = 0; st.total = 0; save(); paint(); });
    paint();
  }

  /* ================= التلاوات المسموعة (mp3quran.net) ================= */
  const reciters = () => load("assets/quran/reciters.json");
  const recKey = (r) => "mahajja-reciter-" + r;
  const pad3 = (n) => String(n).padStart(3, "0");
  let PL = null; // { r, ri, s, names, list }
  function playerEl() {
    let el = document.getElementById("mxPlayer");
    if (el) return el;
    document.body.insertAdjacentHTML("beforeend", `<div class="mx-player" id="mxPlayer" hidden>
      <div class="mp-top"><span class="mp-t"><b id="mpTitle"></b><small id="mpSub"></small></span>
        <button type="button" class="mp-x" id="mpClose" aria-label="إغلاق المشغّل">✕</button></div>
      <audio id="mpAudio" controls preload="none"></audio>
      <small class="mp-err" id="mpErr" hidden>تعذّر تشغيل التلاوة. تحقّقوا من الاتصال أو جرّبوا قارئًا آخر.</small>
    </div>`);
    el = document.getElementById("mxPlayer");
    const au = document.getElementById("mpAudio");
    document.getElementById("mpClose").addEventListener("click", () => { au.pause(); el.hidden = true; document.body.classList.remove("has-player"); });
    /* عند انتهاء السورة يتوقف الصوت ولا ينتقل إلى ما بعدها */
    au.addEventListener("ended", () => { PL = null; markPlaying(); });
    au.addEventListener("error", () => { document.getElementById("mpErr").hidden = false; });
    au.addEventListener("playing", () => { document.getElementById("mpErr").hidden = true; markPlaying(); });
    au.addEventListener("pause", markPlaying);
    return el;
  }
  const markPlaying = () => { const au = document.getElementById("mpAudio"); document.querySelectorAll("[data-tl-s]").forEach((b) => { const on = !!PL && +b.dataset.tlS === PL.s && b.dataset.tlR === PL.r; b.classList.toggle("on", on); const ico = b.querySelector(".tl-play svg"); if (ico) ico.innerHTML = on && au && !au.paused ? '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>' : '<path d="M8 5.5v13l11-6.5z"/>'; }); };
  /* تُحفظ البيانات بعد أول تحميل ليبدأ التشغيل مباشرة مع الضغطة (آيفون يمنع التشغيل بعد انتظار) */
  const PC = {};
  async function playSurah(r, ri, s) {
    const au0 = document.getElementById("mpAudio");
    if (PL && au0 && PL.r === r && PL.ri === ri && PL.s === s) { // ضغطة على السورة الجارية: إيقاف مؤقت/استئناف
      if (au0.paused) au0.play().catch(() => {}); else au0.pause();
      return;
    }
    if (!PC.rc || !PC[r]) { const [a, b] = await Promise.all([reciters(), quran(r)]); PC.rc = a; PC[r] = b; }
    const rc = PC.rc, d = PC[r];
    const rec = rc[r][ri] || rc[r][0];
    PL = { r, ri, s };
    const el = playerEl(), au = document.getElementById("mpAudio");
    document.getElementById("mpTitle").textContent = "سورة " + d.s[s - 1][0];
    document.getElementById("mpSub").textContent = rec[0] + " · رواية " + RW[r];
    document.getElementById("mpErr").hidden = true;
    el.hidden = false; document.body.classList.add("has-player");
    au.src = rec[1] + pad3(s) + ".mp3";
    au.play().catch(() => { /* يضغط المستخدم تشغيل */ });
    markPlaying();
    if ("mediaSession" in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: "سورة " + d.s[s - 1][0], artist: rec[0], album: "رواية " + RW[r] }); } catch (e) { /* */ } }
  }
  /* صفحة «تلاوات القرآن الكريم» */
  async function tilawat(box) {
    box.innerHTML = loading;
    let rc, d;
    const r = riwaya();
    try { [rc, d] = await Promise.all([reciters(), quran(r)]); PC.rc = rc; PC[r] = d; } catch (e) { box.innerHTML = failed; return; }
    let ri = Math.min(+ls.get(recKey(r), 0) || 0, rc[r].length - 1);
    box.innerHTML = `<div class="mx tlw">
      <div class="mx-seg" role="radiogroup" aria-label="اختيار الرواية">${Object.keys(RW).map((k) => `<button type="button" role="radio" aria-checked="${k === r}" class="${k === r ? "on" : ""}" data-tl-rw="${k}"><b>${RW_SHORT[k]}</b><small>${RW[k].replace(RW_SHORT[k] + " ", "")}</small></button>`).join("")}</div>
      <label class="tl-lbl" for="tlRec">القارئ (${ar(rc[r].length)} قرّاء برواية ${RW_SHORT[r]})</label>
      <select class="mx-filter tl-sel" id="tlRec">${rc[r].map((x, i) => `<option value="${i}"${i === ri ? " selected" : ""}>${esc(x[0])}</option>`).join("")}</select>
      <input class="mx-filter" type="search" id="tlFilter" placeholder="ابحثوا عن سورة…" aria-label="بحث عن سورة">
      <div class="mx-list" id="tlList">${d.s.map((x, i) => `<button type="button" class="mx-row tl-row" data-tl-s="${i + 1}" data-tl-r="${r}" data-q="${esc(x[0] + " " + (i + 1))}"><span class="mx-num">${ar(i + 1)}</span><b class="mx-name">${esc(x[0])}</b><span class="tl-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span></button>`).join("")}</div>
      <p class="mx-src">ⓘ التلاوات من موقع <b>mp3quran.net</b> وتُشغَّل منه مباشرة (تحتاج اتصالًا بالإنترنت).</p>
    </div>`;
    box.querySelectorAll("[data-tl-rw]").forEach((b) => b.addEventListener("click", () => { ls.set("mahajja-riwaya", b.dataset.tlRw); tilawat(box); }));
    box.querySelector("#tlRec").addEventListener("change", (e) => { ri = +e.target.value; ls.set(recKey(r), ri); if (PL && PL.r === r) playSurah(r, ri, PL.s); });
    box.querySelectorAll("[data-tl-s]").forEach((b) => b.addEventListener("click", () => playSurah(r, ri, +b.dataset.tlS)));
    const fl = box.querySelector("#tlFilter");
    fl.addEventListener("input", () => { const q = fl.value.trim().replace(/[ًٌٍَُِّْ]/g, ""); box.querySelectorAll(".tl-row").forEach((a) => { a.hidden = !!q && !a.dataset.q.replace(/[ًٌٍَُِّْ]/g, "").includes(q); }); });
    markPlaying();
  }
  /* زر الاستماع في قارئ المصحف: يشغّل السورة المعروضة بالقارئ المختار */
  function bindListen(d) {
    const b = document.getElementById("mxListen");
    if (!b || b.dataset.bound) return;
    b.dataset.bound = "1";
    const r0 = riwaya(); Promise.all([reciters(), quran(r0)]).then(([a, q]) => { PC.rc = a; PC[r0] = q; }).catch(() => {});
    b.addEventListener("click", async () => {
      const r = riwaya();
      let s = 1;
      const pm = document.getElementById("mxPage").classList.contains("pmode") && PG;
      const list = pm ? PG.byPage[PG.cur] || [] : [];
      const f = list.find((x) => x[1] === 1) || list[0];
      if (f) s = f[0];
      else { const vis = [...document.querySelectorAll(".mx-a")].find((el) => el.getBoundingClientRect().bottom > 120); if (vis) s = +vis.dataset.s; }
      playSurah(r, +ls.get(recKey(r), 0) || 0, s);
    });
  }


  /* ================= الأسئلة الدينية والتوعوية ================= */
  /* في الملف: الخيار الأول هو الصحيح دائمًا، وتُخلط الخيارات عند العرض */
  const quizData = () => load("assets/quiz/questions.json");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const qzBest = () => ls.json("mahajja-quiz-best", {});
  function quizIndex(h) {
    return `
    ${h.pageHead("الأسئلة الدينية والتوعوية", "اختبروا معلوماتكم: اختاروا الإجابة، وسيظهر لكم الصواب مع توضيح مختصر.", [["الرئيسية", "#/"], ["نور بيت المسلم", "#/noor"], ["الأسئلة الدينية"]])}
    <section class="wrap section narrow mx qz">
      <div id="qzBox">${loading}</div>
    </section>`;
  }
  async function mountQuizIndex(h) {
    const box = document.getElementById("qzBox");
    let d;
    try { d = await quizData(); } catch (e) { box.innerHTML = failed; return; }
    if (!document.body.contains(box)) return;
    const best = qzBest();
    const n = (id) => d.q.filter((x) => id === "all" || x[0] === id).length;
    /* بطاقات ملوّنة بالباستيل كالمرجع: كل قسم بلون وأيقونة خاصة به */
    const tile = (id, name, em, extra) => `<a class="qz-tile qz-t-${id}" href="#/quiz/${id}"><span class="qz-em" aria-hidden="true">${em}</span><b>${esc(name)}</b><small>${ar(n(id))} سؤالًا${best[id] != null ? " · أفضل " + ar(best[id]) + "٪" : ""}</small></a>`;
    const EM = { quran: "📖", sharia: "⚖️", sira: "🌙", akhlaq: "🤝", makkah: "🕋", madinah: "🕌" };
    box.innerHTML = `<div class="qz-grid">${d.cats.map((c) => tile(c.id, c.name, EM[c.id] || "📚")).join("")}</div>
      <a class="qz-tile qz-t-all qz-wide" href="#/quiz/all"><span class="qz-em" aria-hidden="true">✨</span><span><b>أسئلة منوّعة من كل الأقسام</b><small>${ar(n("all"))} سؤالًا</small></span></a>`;
  }
  function quizPlay(h, cat) {
    return `
    <section class="wrap section narrow mx qz">
      <div class="mx-bar">${back("#/quiz", "الأسئلة الدينية")}<b class="mx-bar-t" id="qzTitle">…</b><span class="qz-score" id="qzScore"></span></div>
      <div class="qz-prog"><i id="qzProg"></i></div>
      <div id="qzBox">${loading}</div>
    </section>`;
  }
  async function mountQuizPlay(h, cat) {
    const box = document.getElementById("qzBox");
    let d;
    try { d = await quizData(); } catch (e) { box.innerHTML = failed; return; }
    if (!document.body.contains(box)) return;
    const c = d.cats.find((x) => x.id === cat);
    const pool = d.q.filter((x) => cat === "all" || x[0] === cat);
    if (!pool.length) { box.innerHTML = failed; return; }
    document.getElementById("qzTitle").textContent = c ? c.name : "أسئلة منوّعة";
    document.title = (c ? c.name : "أسئلة منوّعة") + " — الأسئلة الدينية";
    let qs, i, right;
    const $ = (id) => document.getElementById(id);
    const start = () => { qs = shuffle(pool); i = 0; right = 0; show(); }; // الجولة تشمل كل أسئلة القسم دون تحديد عددها
    const bar = () => { $("qzProg").style.width = (100 * i / qs.length) + "%"; $("qzScore").textContent = ar(right) + " / " + ar(qs.length); };
    function show() {
      bar();
      const q = qs[i];
      const opts = shuffle(q[2].map((t, k) => [t, k === 0]));
      box.innerHTML = `
        <p class="qz-n">السؤال ${ar(i + 1)} من ${ar(qs.length)}</p>
        <h2 class="qz-q">${esc(q[1])}</h2>
        <div class="qz-opts">${opts.map((o, k) => `<button type="button" class="qz-opt" data-ok="${o[1] ? 1 : 0}"><span class="qz-l">${"أبجد"[k]}</span><span>${esc(o[0])}</span></button>`).join("")}</div>
        <div class="qz-exp" id="qzExp" hidden></div>`;
      box.querySelectorAll(".qz-opt").forEach((b) => b.addEventListener("click", () => {
        if (box.querySelector(".qz-opts.done")) return;
        const ok = b.dataset.ok === "1";
        if (ok) right++;
        box.querySelector(".qz-opts").classList.add("done");
        box.querySelectorAll(".qz-opt").forEach((x) => { x.disabled = true; if (x.dataset.ok === "1") x.classList.add("ok"); });
        if (!ok) b.classList.add("bad");
        if (navigator.vibrate) navigator.vibrate(ok ? 15 : [30, 60, 30]);
        const ex = $("qzExp");
        ex.innerHTML = `<b class="${ok ? "ok" : "bad"}">${ok ? "✓ إجابة صحيحة، بارك الله فيكم" : "✗ الإجابة الصحيحة: " + esc(q[2][0])}</b><p>${esc(q[3])}</p>
          <button type="button" class="btn qz-next" id="qzNext">${i + 1 < qs.length ? "السؤال التالي ‹" : "عرض النتيجة"}</button>`;
        ex.hidden = false;
        $("qzScore").textContent = ar(right) + " / " + ar(qs.length);
        $("qzNext").addEventListener("click", () => { i++; if (i < qs.length) show(); else end(); window.scrollTo({ top: 0, behavior: "smooth" }); });
        setTimeout(() => ex.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
      }));
    }
    function end() {
      bar();
      const pct = Math.round(100 * right / qs.length);
      const best = qzBest(); const rec = best[cat] == null || pct > best[cat];
      if (rec) { best[cat] = pct; ls.set("mahajja-quiz-best", JSON.stringify(best)); }
      const msg = pct >= 90 ? "ممتاز! زادكم الله علمًا" : pct >= 70 ? "أحسنتم، بارك الله فيكم" : pct >= 50 ? "جيد، ومع المراجعة تزدادون" : "لا بأس، أعيدوا المحاولة لتتعلموا أكثر";
      box.innerHTML = `<div class="qz-end">
        <div class="qz-ring"><b>${ar(right)}</b><small>من ${ar(qs.length)}</small></div>
        <h2>${msg}</h2>
        <p>${rec && pct >= 50 ? "🎉 هذه أفضل نتيجة لكم في هذا القسم" : rec ? "نتيجتكم: " + ar(pct) + "٪" : "أفضل نتيجة سابقة لكم: " + ar(best[cat]) + "٪"}</p>
        <div class="qz-acts"><button type="button" class="btn" id="qzAgain">جولة جديدة</button><a class="btn ghost" href="#/quiz">اختيار قسم آخر</a></div>
      </div>`;
      $("qzAgain").addEventListener("click", start);
    }
    start();
  }

  /* ================= الربط مع التطبيق ================= */
  window.MHX = {
    tilawat,
    view(area, seg, params, h) {
      if (area === "mushaf") return !seg[1] ? mushafIndex(h) : mushafRead(h, ["j", "h", "p"].includes(seg[1]) ? seg[1] : "s", Number(seg[2]));
      if (area === "adhkar") return !seg[1] ? adhkarIndex(h) : adhkarCat(h, Number(seg[1]));
      if (area === "tasbih") return tasbih(h, seg[1] === "adhkar");
      if (area === "quiz") return !seg[1] ? quizIndex(h) : quizPlay(h, seg[1]);
      return null;
    },
    mount(area, seg, params, h) {
      if (area === "mushaf") {
        document.querySelectorAll("[data-mx-rw]").forEach((b) => b.addEventListener("click", () => { ls.set("mahajja-riwaya", b.dataset.mxRw); window.dispatchEvent(new HashChangeEvent("hashchange")); }));
        document.querySelectorAll("[data-mx-size]").forEach((b) => b.addEventListener("click", () => { ls.set("mahajja-mushaf-size", Math.min(SIZES.length - 1, Math.max(0, +ls.get("mahajja-mushaf-size", 3) + +b.dataset.mxSize))); applySize(); }));
        return !seg[1] ? mountMushafIndex(h) : mountMushafRead(h, ["j", "h", "p"].includes(seg[1]) ? seg[1] : "s", Number(seg[2]), params);
      }
      if (area === "adhkar") return !seg[1] ? mountAdhkarIndex(h) : mountAdhkarCat(h, Number(seg[1]));
      if (area === "tasbih") return mountTasbih(seg[1] === "adhkar");
      if (area === "quiz") return !seg[1] ? mountQuizIndex(h) : mountQuizPlay(h, seg[1]);
    },
  };
})();
