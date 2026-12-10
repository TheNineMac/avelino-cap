// Service worker de la versión web (iPhone / PWA): guarda el programa para que funcione sin conexión.
//
// Al instalarse lee index.html y guarda todos los "datos/*.js" que enlaza, así que al añadir
// un examen nuevo basta con subir sus ficheros: no hay que tocar este archivo.
// Estrategia: se responde al momento con lo guardado y, si hay conexión, se descarga la versión
// nueva en segundo plano (se verá la próxima vez que se abra el programa).

const CACHE = "avelino-cap-v1";
const BASE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icono.png",
  "./icono.svg",
  "./apple-touch-icon.png",
  "./icono-192.png",
  "./icono-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(BASE);
    const html = await (await cache.match("./index.html")).text();
    const datos = [...html.matchAll(/<script\s+src="(datos\/[^"]+)"/g)].map((m) => "./" + m[1]);
    await cache.addAll(datos);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      if (nombre !== CACHE) await caches.delete(nombre);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardada = await cache.match(req, { ignoreSearch: true });
    const red = fetch(req).then((resp) => {
      if (resp && resp.ok) cache.put(req, resp.clone());
      return resp;
    }).catch(() => null);

    if (guardada) {
      event.waitUntil(red);
      return guardada;
    }
    return (await red) || (req.mode === "navigate" ? cache.match("./index.html") : Response.error());
  })());
});
