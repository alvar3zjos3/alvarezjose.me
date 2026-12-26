// El generador sustituye la versión al cambiar los archivos publicados.
const prefix = "alvarezjose-shell-";
const version = prefix + "__BUILD__";
const initial = [
  "/",
  "/app.js",
  "/styles.css",
  "/fuentes/inter.woff2",
  "/arte/forma-1.webp",
  "/manifest.json",
  "/favicon.svg",
  ...__COVERS__,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(initial))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(prefix) && key !== version)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function fetchPage(request) {
  let response;
  try {
    response = await fetch(request);
  } catch {
    const saved = await caches.match(request, { cacheName: version });
    return (
      saved ||
      new Response("No hay una copia sin conexión de esta página.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      })
    );
  }
  if (response.ok && response.type === "basic" && !response.redirected) {
    try {
      const cache = await caches.open(version);
      await cache.put(request, response.clone());
    } catch {
      // Una cuota agotada no debe impedir la navegación.
    }
  }
  return response;
}
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    url.origin !== self.location.origin ||
    event.request.method !== "GET" ||
    url.search
  )
    return;
  if (
    initial.includes(url.pathname) ||
    url.pathname.startsWith("/proyectos/") ||
    url.pathname.startsWith("/arte/")
  ) {
    event.respondWith(fetchPage(event.request));
  }
});
