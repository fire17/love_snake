const version='love-snake-4'
const files=['/','/index.html','/atlas.html','/link.css','/link.js','/system.html','/scope.js','/rules.js','/scope.css','/game.css','/title.svg','/mark.svg','/app.js','/relay.js','/engine.js','/paint.js','/snake.wasm','/vendor/peerjs.min.js','/vendor/qr.min.js','/vendor/space.woff2','/manifest.webmanifest','/icon192.png','/icon512.png']
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('love-snake-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==self.location.origin||e.request.method!=='GET'||!files.includes(u.pathname))return
 e.respondWith(caches.open(version).then(cache=>cache.match(u.pathname)).then(hit=>hit||fetch(e.request)))
})
