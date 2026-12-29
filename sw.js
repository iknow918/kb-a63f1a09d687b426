// 한 번 열어 두면 인터넷이 끊겨도 글과 사진이 열려요. 지도 그림은 인터넷이 필요해요. 고치면 C의 숫자를 올리세요.
const C='kobe-v5',CORE=['./','app.css','app.js','data.js','lib/leaflet.js','lib/leaflet.css','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(C);await c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})));const t=await(await c.match('data.js')).text();const ids=[...t.matchAll(/^(?:const P=\{)?"(\w+)":\{"n"/gm)].map(m=>'img/'+m[1]+'.jpg');await Promise.allSettled(ids.map(u=>c.add(u)));self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kobe-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith((async()=>{const c=await caches.open(C),k=e.request.mode==='navigate'?'./':e.request,old=await c.match(k,{ignoreSearch:true});const net=fetch(u.pathname.includes('/img/')||e.request.mode==='navigate'?e.request:new Request(e.request,{cache:'no-cache'})).then(r=>{if(r.ok)c.put(k,r.clone());return r});if(old&&u.pathname.includes('/img/')){net.catch(()=>{});return old}
if(!old)return net;return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(()=>r(old),3000))])})())});
