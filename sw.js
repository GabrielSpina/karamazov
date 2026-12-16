const key='kara-v4'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','reader.js','sync.js','livro.js','reader.css','creditos.txt','icon.svg','manifest.webmanifest'])))
self.onfetch=e=>{if(e.request.method!=="GET"||!e.request.url.startsWith(self.registration.scope))return;e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request))))}


