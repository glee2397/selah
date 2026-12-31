const VERSION='8cc61a3fb096';
const BASE=self.registration.scope;
const folder=new URL(BASE).pathname;
const prefix='selah-shell'+(folder==='/'?'':':'+encodeURIComponent(folder))+'-';
const NAME=prefix+VERSION;
const ASSETS=['./','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-180.png'];
const key=path=>new URL(path,BASE).href;
self.addEventListener('install',ev=>ev.waitUntil((async()=>{
  const store=await caches.open(NAME);
  const items=await Promise.all(ASSETS.map(async path=>{
    const res=await fetch(key(path),{cache:'reload',credentials:'same-origin'});
    if(!res.ok||res.redirected||res.type==='opaque')throw Error('App file unavailable');
    const data=await res.arrayBuffer();
    if(path==='./'&&!new TextDecoder().decode(data).includes('selah-version="'+VERSION+'"'))throw Error('Invalid app shell');
    if(path.endsWith('.png')&&new Uint8Array(data)[0]!==137)throw Error('Invalid icon');
    if(path.endsWith('.webmanifest'))JSON.parse(new TextDecoder().decode(data));
    const headers=new Headers(res.headers);
    for(const k of ['content-encoding','content-length','transfer-encoding','vary','set-cookie','content-security-policy-report-only'])headers.delete(k);
    headers.set('X-Selah-Version',VERSION);
    return [key(path),new Response(data,{status:200,headers})];
  }));
  await Promise.all(items.map(([k,v])=>store.put(k,v)));
  await self.skipWaiting();
})()));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
  await self.clients.claim();
  for(const k of await caches.keys())if(k.startsWith(prefix)&&/^[a-f0-9]{12}$/.test(k.slice(prefix.length))&&k!==NAME)await caches.delete(k);
})()));
self.addEventListener('fetch',ev=>{
  const r=ev.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  const path=u.origin+u.pathname;
  const index=path===BASE||path===key('index.html');
  if(!index&&!ASSETS.some(x=>key(x)===path))return;
  if(u.search&&!index)return;
  if(index&&u.search&&!['?source=home','?standalone=1','?v=3','?v=4','?v=41','?v=42','?v=5','?v=6','?v=7','?v=8'].includes(u.search))return;
  ev.respondWith((async()=>{
    const response=await caches.match(index?BASE:path,{cacheName:NAME,ignoreVary:true});
    return response||fetch(r);
  })());
});
