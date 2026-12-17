
const CACHE = "alquran-pro-v1";
const QURAN_CACHE = "alquran-text-v1";
const AUDIO_CACHE = "sudais-audio-v1";

const APP_FILES = [
  "./",
  "./index.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(APP_FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k =>
        ![CACHE,QURAN_CACHE,AUDIO_CACHE].includes(k)
      ).map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if(request.method !== "GET") return;

  const url = new URL(request.url);

  // Previously downloaded Sudais audio
  if(url.hostname === "everyayah.com"){
    event.respondWith((async () => {
      const cache = await caches.open(AUDIO_CACHE);
      const saved = await cache.match(request.url);
      if(saved) return saved;

      try{
        return await fetch(request);
      }catch(error){
        return new Response("Audio not downloaded for offline use.",{
          status:503
        });
      }
    })());
    return;
  }

  // Quran text and Surah list
  if(url.hostname === "api.alquran.cloud"){
    event.respondWith((async () => {
      const cache = await caches.open(QURAN_CACHE);
      const saved = await cache.match(request);
      if(saved) return saved;

      try{
        const response = await fetch(request);
        if(response.ok){
          await cache.put(request,response.clone());
        }
        return response;
      }catch(error){
        return new Response(
          JSON.stringify({code:503,data:null}),
          {status:503,headers:{"Content-Type":"application/json"}}
        );
      }
    })());
    return;
  }

  // App files
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(request);
    if(saved) return saved;

    try{
      const response = await fetch(request);
      if(response.ok) await cache.put(request,response.clone());
      return response;
    }catch(error){
      return cache.match("./index.html");
    }
  })());
});
