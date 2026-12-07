/* =========================================================
   عامل الخدمة — منصة المحجة البيضاء (الموقع العام)
   • الصفحة والملفات البرمجية: من الشبكة أولًا (فتظهر التحديثات فورًا)،
     ومن النسخة المحفوظة عند انقطاع الإنترنت.
   • الصور والخطوط: من النسخة المحفوظة فورًا، وتُحدَّث في الخلفية.
   • لا يتدخل في: لوحة الإدارة، وطلبات Supabase (البيانات والحسابات)،
     وتشغيل الصوت (طلبات Range)، وأي طلب غير GET.
   ========================================================= */
const CACHE = "mahajja-v46";
const SHELL = [
  "./", "index.html", "css/style.css", "js/data.js", "js/core.js", "js/cloud.js", "js/extras.js", "js/app.js",
  "assets/logo-mahajja.png", "assets/logo-splash.png", "assets/logo-mark.png", "assets/logo.png", "assets/icons/icon-192.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const STATIC_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com", "cdn.jsdelivr.net"];

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.headers.has("range")) return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (same && url.pathname.includes("/admin/")) return;
  if (!same && !STATIC_HOSTS.includes(url.hostname)) return;

  if (req.mode === "navigate") { e.respondWith(networkFirst(req, "index.html")); return; }
  if (same && /\.(css|js|webmanifest)$/.test(url.pathname)) { e.respondWith(networkFirst(req)); return; }
  e.respondWith(staleWhileRevalidate(req));
});

async function networkFirst(req, fallback) {
  const cache = await caches.open(CACHE);
  try {
    /* تجاوز ذاكرة المتصفح المؤقتة (10 دقائق في GitHub Pages) حتى يظهر كل تحديث فورًا */
    const res = await fetch(req.mode === "navigate" ? new Request(req.url, { cache: "no-cache", credentials: "same-origin" }) : new Request(req, { cache: "no-cache" }));
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(req, { ignoreSearch: true })) || (fallback && (await cache.match(fallback, { ignoreSearch: true }))) || Response.error();
  }
}
async function staleWhileRevalidate(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}
