// V94 recovery: native clients use the network; PWA retains complete selected releases.
const META='marks-release-control', scope=self.registration.scope;
const key=new URL('__active_release__',scope).href;
const shell=['index.html','style.css','config.js','dialogs.js','cloud.js','updater.js','register-sw.js','app.js','report.js','countdown.js','class-links.js','papers.js','notifications.js','manifest.webmanifest','app-icon-maskable-512.png','app-icon-192.png','app-icon-512.png'];
const url=p=>new URL(p,scope).href;
async function active(){return (await (await caches.open(META)).match(key))?.text();}
async function complete(v){if(!v||!await caches.has('marks-release-'+v))return false;const c=await caches.open('marks-release-'+v);return (await Promise.all(shell.map(p=>c.match(url(p))))).every(Boolean);}
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE_MANUAL_WORKER')self.skipWaiting();});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(scope))return;const p=u.pathname.slice(new URL(scope).pathname.length);const nav=r.mode==='navigate';if(u.searchParams.has('_release_download')||p==='version.json'||p==='android-release.json'||p==='MarksTracker-Android.apk')return;if(!shell.includes(p)&&!(nav&&(p===''||p==='index.html')))return;
e.respondWith((async()=>{const client=e.clientId?await self.clients.get(e.clientId):null;const native=/MarksTrackerNative\//i.test(r.headers.get('User-Agent')||'')||[u.href,client?.url].some(x=>x&&new URL(x).searchParams.get('desktop')==='1');if(native)return fetch(r,{cache:'no-store'});const v=await active();const requested=nav?v:u.searchParams.get('v');const selected=requested&&requested!=='32'&&await complete(requested)?requested:v;if(await complete(selected)){const c=await caches.open('marks-release-'+selected);const hit=await c.match(url(nav?'index.html':p));if(hit)return hit;}return fetch(r,{cache:'no-store'});})());});
