// V124: refresh verified release on worker installation; retain offline recovery baseline.
// Release revision: 126 compact Forest shortcuts and desktop navigation.
const BASE=101, META='marks-release-control', scope=self.registration.scope;
const url=p=>new URL(p,scope).href, key=url('__active_release__');
const shell=['index.html','style.css','config.js','dialogs.js','cloud.js','updater.js','register-sw.js','app.js','report.js','countdown.js','class-links.js','papers.js','notifications.js','manifest.webmanifest','app-icon-maskable-512.png','app-icon-192.png','app-icon-512.png'];
const valid=v=>Number.isSafeInteger(Number(v))&&Number(v)>=BASE;
async function complete(v){if(!valid(v)||!await caches.has('marks-release-'+v))return false;const c=await caches.open('marks-release-'+v);return (await Promise.all(shell.map(p=>c.match(url(p))))).every(Boolean);}
async function active(){const v=await (await (await caches.open(META)).match(key))?.text();return await complete(v)?Number(v):BASE;}
async function recover(){
 const r=await fetch(url('version.json'),{cache:'no-store'});if(!r.ok)throw Error('Manifest unavailable');const m=await r.json();if(!valid(m.version))throw Error('Recovery manifest mismatch');const release=m.version;
 const entries=new Map(m.files.map(f=>[f.path,f]));const verified=[];
 for(const p of shell){const f=entries.get(p);if(!f||!f.sha256)throw Error('Missing manifest entry '+p);const u=new URL(url(p));u.searchParams.set('_release_download','1');u.searchParams.set('v',String(release));const res=await fetch(u,{cache:'no-store'});if(!res.ok)throw Error('Download failed '+p);const bytes=await res.arrayBuffer();const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');if(bytes.byteLength!==f.bytes||hash!==f.sha256)throw Error('Verification failed '+p);const headers=new Headers(res.headers);headers.delete('content-encoding');headers.delete('content-length');verified.push([url(p),new Response(bytes,{headers})]);}
 const staged=await caches.open('marks-release-'+release);for(const [path,response] of verified)await staged.put(path,response);
 if(!await complete(release))throw Error('Incomplete recovery');await (await caches.open(META)).put(key,new Response(String(release)));
}
self.addEventListener('install',e=>e.waitUntil((async()=>{await recover();await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const v=await active();await (await caches.open(META)).put(key,new Response(String(v)));await self.clients.claim();})()));
self.addEventListener('message',e=>{if(e.data?.type==='ACTIVATE_MANUAL_WORKER')e.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(scope))return;const p=u.pathname.slice(new URL(scope).pathname.length),nav=r.mode==='navigate';if(u.searchParams.has('_release_download')||p==='version.json')return;if(!shell.includes(p)&&!(nav&&(p===''||p==='index.html')))return;
 e.respondWith((async()=>{try{const client=e.clientId?await self.clients.get(e.clientId):null;const native=/MarksTrackerNative\//i.test(r.headers.get('User-Agent')||'')||[u.href,client?.url].some(x=>x&&new URL(x).searchParams.get('desktop')==='1');if(!native){const v=await active();const requested=u.searchParams.get('v');const selected=!nav&&await complete(requested)?requested:v;if(await complete(selected)){const hit=await (await caches.open('marks-release-'+selected)).match(url(nav?'index.html':p));if(hit)return hit;}}}catch(err){console.warn('Release cache unavailable',err);}return fetch(r,{cache:'no-store'});})());});
