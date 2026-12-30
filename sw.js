/* v2.8: versioned offline menu, no sensitive URL keys, small first install. */
const CACHE_NAME='basris-bar-v400';
const CORE=['./gorunum.css?v=400','./gorunum.js?v=400','./venue-start.js?v=400','./index.html','./stil.css?v=400','./campaign-menu-v21.css?v=400','./icerik.js?v=400','./backend.js?v=400','./brand.js?v=400','./brand.css?v=400','./bootstrap.js?v=400','./yilbasi.js?v=400','./yilbasi.css?v=400','./siparis-live.js?v=400','./dil.js?v=400','./motor.js?v=400','./efekt.js?v=400','./zaman.js?v=400','./siparis.js?v=400','./bar.js?v=400','./arama.js?v=400','./yardimci.js?v=400','./yardimci.css?v=400','./gece.js?v=400','./gece.css?v=400','./baglanti.js?v=400','./manifest.json'];
const IMAGES=["./img/a-brownie.webp", "./img/a-cips.webp", "./img/a-kurabiye.webp", "./img/a-meyve.webp", "./img/a-patates.webp", "./img/a-peynir.webp", "./img/a-sogan.webp", "./img/a-tavuk.webp", "./img/a-zeytin.webp", "./img/ananas-b.webp", "./img/ananas.webp", "./img/bardak0.webp", "./img/bardak1.webp", "./img/bardak2.webp", "./img/bardak3.webp", "./img/bardak4.webp", "./img/bardak5.webp", "./img/buz-b.webp", "./img/buz.webp", "./img/cekirdek-b.webp", "./img/cekirdek.webp", "./img/cephe-k.webp", "./img/cephe.webp", "./img/cikolata-b.webp", "./img/cikolata.webp", "./img/cilek-b.webp", "./img/cilek.webp", "./img/damla-b.webp", "./img/damla.webp", "./img/filiz-b.webp", "./img/filiz.webp", "./img/k-aperol.webp", "./img/k-blue.webp", "./img/k-espresso.webp", "./img/k-margarita.webp", "./img/k-mojito.webp", "./img/k-negroni.webp", "./img/k-pina.webp", "./img/k-sex.webp", "./img/k-white.webp", "./img/kabuk-b.webp", "./img/kabuk.webp", "./img/karamel-b.webp", "./img/karamel.webp", "./img/kiraz-b.webp", "./img/kiraz.webp", "./img/kk-aperol.webp", "./img/kk-blue.webp", "./img/kk-espresso.webp", "./img/kk-margarita.webp", "./img/kk-mojito.webp", "./img/kk-negroni.webp", "./img/kk-pina.webp", "./img/kk-sex.webp", "./img/kk-white.webp", "./img/kucuk0.webp", "./img/kucuk1.webp", "./img/kucuk2.webp", "./img/kucuk3.webp", "./img/kucuk4.webp", "./img/kucuk5.webp", "./img/lime-b.webp", "./img/lime.webp", "./img/limon-b.webp", "./img/limon.webp", "./img/logo-k.webp", "./img/logo.webp", "./img/mango-b.webp", "./img/mango.webp", "./img/mangokup-b.webp", "./img/mangokup.webp", "./img/mersin-b.webp", "./img/mersin.webp", "./img/portakal-b.webp", "./img/portakal.webp", "./img/rulo-b.webp", "./img/rulo.webp", "./img/yaprak-b.webp", "./img/yaprak.webp"];
// Ek diller yalnız seçilince indirilir, sonra çevrimdışı da çalışır.
const LAZY=['./dil-de.js?v=400','./dil-ru.js?v=400','./dil-ar.js?v=400'];
const SCOPE=new URL(self.registration.scope),canonical=new URL('./index.html',SCOPE).href,coreURLs=new Set([...CORE,...LAZY].map(x=>new URL(x,SCOPE).href)),imageURLs=new Set(IMAGES.map(x=>new URL(x,SCOPE).href));
const PRIORITY=IMAGES.filter(x=>/\/(?:logo-k|logo|bardak0|cephe-k|kucuk\d+|kk-[a-z]+|a-[a-z]+)\.webp$/.test(x));
const offlinePage=()=>new Response('<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Bağlantı gerekli</title><body style="background:#141124;color:#fff;font:16px system-ui;padding:2rem"><h1>İnternet bağlantısı gerekli</h1><p>Yönetim, personel ve sipariş takibi çevrimdışı kullanılamaz. Bağlantınız geldiğinde sayfayı yenileyin.</p><a style="color:#f3c678" href="./">Dijital menüye dön</a></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
self.addEventListener('install',e=>{e.waitUntil((async()=>{
 const cache=await caches.open(CACHE_NAME);await cache.addAll(CORE.map(x=>new Request(new URL(x,SCOPE),{cache:'reload'})));
 // Only thumbnails/common imagery on first install. Full-size images are stored on visit.
 await Promise.allSettled(PRIORITY.map(x=>cache.add(new Request(new URL(x,SCOPE),{cache:'reload'}))));
 await self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
 const keys=await caches.keys(),cache=await caches.open(CACHE_NAME);
 // Keep previously downloaded images, never previous navigation or token-bearing URLs.
 for(const k of keys.filter(k=>k.startsWith('basris-bar-')&&k!==CACHE_NAME)){
  const old=await caches.open(k);for(const req of await old.keys())if(imageURLs.has(req.url)&&!await cache.match(req)){const r=await old.match(req);if(r?.ok)await cache.put(req,r).catch(()=>{})}
  await caches.delete(k);
 }
 await self.clients.claim()
})())});
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return;
 if(req.mode==='navigate'){
  const menu=url.pathname===SCOPE.pathname||url.pathname===new URL('./index.html',SCOPE).pathname;
  e.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{const r=await fetch(req,{cache:'no-store'});if(r.ok&&menu&&!url.search)await cache.put(canonical,r.clone()).catch(()=>{});return r}
   catch{return menu?(await cache.match(canonical)||offlinePage()):offlinePage()}
  })());return
 }
 // Never cache unknown routes, auth RPCs, arbitrary query variants or user-specific URLs.
 if(!coreURLs.has(url.href)&&!imageURLs.has(url.href))return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE_NAME),hit=await cache.match(req);if(hit)return hit;try{const r=await fetch(req);if(r.ok)await cache.put(req,r.clone()).catch(()=>{});return r}catch{return Response.error()}})())
});
