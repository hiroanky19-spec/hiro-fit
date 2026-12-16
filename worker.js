const cacheName='hf-shell-1.2.1',prefix=new URL('./',self.location).href
self.addEventListener('install',ev=>ev.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','icon.png','gate.js','manifest.webmanifest','application.bin?v=1.2.1','vision/ort.wasm.min.js','vision/ort-wasm-simd-threaded.mjs','vision/ort-wasm-simd-threaded.wasm'])).then(()=>self.skipWaiting())))
self.addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(prefix)||e.request.url.includes('/food-v1-'))return
e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request))||fetch(e.request)))})
