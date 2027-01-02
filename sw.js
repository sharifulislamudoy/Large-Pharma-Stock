// Latest version when online; the saved copy when offline or when the network has not answered in 3 seconds.
// Live stock (/api/) is never saved, so an old figure can not pass for today's.
const C='lp-stock',FILES=['./','count.html','pending.html','search.js','live.js','stock.js','pending.js','install.js','shop-catalog.json','app.js','platform.js','merge.js','carton.js','products.json','issues.json','exceljs.min.js','manifest.webmanifest','icon.svg','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).pathname.startsWith('/api/'))return;
  const net=fetch(e.request).then(async r=>{if(r.ok){const k=r.clone();await caches.open(C).then(c=>c.put(e.request,k)).catch(()=>{})}return r});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{const old=await caches.match(e.request);if(!old)return net.catch(()=>Response.error());
    return Promise.race([net.catch(()=>old),new Promise(ok=>setTimeout(ok,3000,old))])})())});
