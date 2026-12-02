// Manual release selection. Keep previous caches for already-open clients.
const META='marks-release-control';
const scope=self.registration.scope;
const key=new URL('__active_release__',scope).href;
const shell=['index.html','style.css','config.js','dialogs.js','cloud.js','updater.js','register-sw.js','app.js','report.js','countdown.js','class-links.js','papers.js','notifications.js','manifest.webmanifest','app-icon-maskable-512.png','app-icon-192.png','app-icon-512.png'];
async function active(){return (await (await caches.open(META)).match(key))?.text();}
async function initialize(){if(await active())return;const cache=await caches.open('marks-release-83');await cache.addAll(shell.map(p=>new Request(new URL(p,scope),{cache:'reload'})));await (await caches.open(META)).put(key,new Response('83'));}
self.addEventListener('install',e=>e.waitUntil(initialize()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE_MANUAL_WORKER')self.skipWaiting();});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(scope))return;const path=u.pathname.slice(new URL(scope).pathname.length);if(u.searchParams.has('_release_download')||path==='version.json'||!shell.includes(path)&&!(r.mode==='navigate'&&(path===''||path==='index.html')))return;
e.respondWith((async()=>{const version=await active();if(!version)return fetch(r);const requested=r.mode==='navigate'?version:u.searchParams.get('v');const selected=requested&&requested!=='32'&&await caches.has('marks-release-'+requested)?requested:version;const cache=await caches.open('marks-release-'+selected);const hit=await cache.match(new URL(r.mode==='navigate'?'index.html':path,scope).href);return hit||new Response('Release file unavailable. Please reopen the app.',{status:503});})());});
