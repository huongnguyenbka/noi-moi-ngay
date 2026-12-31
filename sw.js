// Giữ app mở được khi không có mạng. Gói giọng đọc do app tự lưu riêng.
const V = "nmn-app-df9ebc5a65", FILES = ["./", "manifest.webmanifest", "icon-180.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("nmn-app-") && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || /\.(zip|json)$/.test(u.pathname)) return;
  if (e.request.mode === "navigate") // có mạng thì lấy bản mới, mất mạng hoặc quá chậm thì dùng bản đã lưu
    return e.respondWith((async () => {
      const c = await caches.open(V), old = await c.match("./");
      const net = fetch(e.request).then(r => { if (r.ok) c.put("./", r.clone()); return r; });
      if (!old) return net;
      net.catch(() => { });
      return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 3000))]).then(r => r.ok ? r : old);
    })());
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
