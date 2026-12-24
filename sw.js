const version='waymark-5'
const assets=['./','./index.html','./app.js?v=5','./features.js?v=5','./routes.js?v=3','./landscape.js?v=5','./style.css?v=5','./forest.webp','./harbor.webp','./manifest.webmanifest','./icon-192.png','./icon-512.png',...['wind','river','waves','thunder','birds','bell','chimes'].map(k=>'./audio/'+k+'.wav')]
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(assets.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('waymark-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
  const cache=await caches.open(version)
  const hit=await cache.match(event.request.mode==='navigate'?'./index.html':event.request)
  return hit||fetch(event.request)
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(self.clients.matchAll({type:'window'}).then(list=>list.length?list[0].focus():self.clients.openWindow('./')))
})
