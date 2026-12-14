const key='kara-v1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','reader.js','capitulo.js','icon.svg','manifest.webmanifest'])))
self.onfetch=e=>e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request))))
