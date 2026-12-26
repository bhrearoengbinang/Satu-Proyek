// Network-first: online selalu ambil versi terbaru, offline pakai salinan terakhir.
// Request ke Supabase (auth/database/storage) dan callback OAuth selalu langsung ke jaringan.
const CACHE = "satuproyek-v10";
const ASSETS = ["./", "index.html", "manifest.json", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith("http")) return;
  const u = new URL(req.url);
  if (u.hostname.endsWith(".supabase.co") || u.searchParams.has("code")) return;
  e.respondWith(
    fetch(req)
      .then(r => {
        if (r && (r.ok || r.type === "opaque")) {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return r;
      })
      .catch(() => caches.match(req).then(r =>
        r || (req.mode === "navigate" ? caches.match("index.html").then(x => x || caches.match("./")) : Response.error())
      ))
  );
});
